/**
 * Parser Offline de Cartão de Ponto em PDF (Motiva / RM Chronus / Metrô Bahia)
 * Funciona 100% no navegador (inclusive via file:// sem servidor e sem CDN),
 * utilizando DecompressionStream('deflate'), extração de ToUnicode CMap e
 * reconstrução espacial por coordenadas (x, y).
 */

(function (global) {
  'use strict';

  function latin1FromBytes(bytes) {
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return out;
  }

  async function inflateWithFormat(fmt, payload) {
    const ds = new DecompressionStream(fmt);
    const readerPromise = new Response(ds.readable).arrayBuffer();
    const writer = ds.writable.getWriter();
    await Promise.all([
      writer.write(payload).catch(() => {}),
      writer.close().catch(() => {}),
      readerPromise
    ]);
    const buf = await readerPromise;
    return new Uint8Array(buf);
  }

  async function inflateBytes(bytes) {
    if (typeof DecompressionStream === 'undefined' || !bytes || bytes.length < 2) {
      return null;
    }
    const cmf = bytes[0];
    const flg = bytes[1];
    const isZlib = (cmf & 0x0f) === 8 && ((cmf * 256 + flg) % 31 === 0);
    if (!isZlib) return null;

    // PDFs gerados pelo DevExpress usam cabeçalho zlib 0x58 0x85 (janela 8KB),
    // porém com back-references de até 32KB. Usando deflate-raw sem os 2 bytes
    // de header e 4 bytes Adler-32 força janela de 32KB com 100% de compatibilidade.
    const candidates = [];
    if ((flg & 0x20) === 0 && bytes.length > 6) {
      candidates.push(['deflate-raw', bytes.subarray(2, bytes.length - 4)]);
      candidates.push(['deflate-raw', bytes.subarray(2)]);
    }
    candidates.push(['deflate', bytes]);

    for (const [fmt, payload] of candidates) {
      try {
        return await inflateWithFormat(fmt, payload);
      } catch (_) {
        // tenta próximo formato
      }
    }
    return null;
  }

  /**
   * Extrai os blocos stream...endstream relevantes de um PDF binário e
   * descompacta apenas streams FlateDecode (ignorando imagens/fontes binárias).
   */
  async function extractStreams(arrayBuffer) {
    const rawBytes = new Uint8Array(arrayBuffer);
    const rawStr = latin1FromBytes(rawBytes);
    const results = [];

    const re = /\bstream\r?\n/g;
    let match;
    while ((match = re.exec(rawStr)) !== null) {
      const startOffset = match.index + match[0].length;
      const dictCtx = rawStr.slice(Math.max(0, match.index - 260), match.index);
      if (/\/Subtype\s*\/Image\b/i.test(dictCtx) || /\/Length1\b/i.test(dictCtx)) {
        continue;
      }

      // Usa /Length do dicionário se disponível para recorte exato dos bytes binários
      const lenMatch = dictCtx.match(/\/Length\s+(\d+)\b/);
      let slice;
      if (lenMatch) {
        const declaredLen = parseInt(lenMatch[1], 10);
        slice = rawBytes.subarray(startOffset, startOffset + declaredLen);
        re.lastIndex = startOffset + declaredLen;
      } else {
        const endIdx = rawStr.indexOf('endstream', startOffset);
        if (endIdx < 0) continue;
        let endByte = endIdx;
        if (rawStr[endByte - 1] === '\n') endByte--;
        if (rawStr[endByte - 1] === '\r') endByte--;
        slice = rawBytes.subarray(startOffset, endByte);
        re.lastIndex = endIdx + 9;
      }

      let text = null;
      if (/\/FlateDecode\b/i.test(dictCtx)) {
        const inflated = await inflateBytes(slice);
        text = inflated ? latin1FromBytes(inflated) : latin1FromBytes(slice);
      } else {
        text = latin1FromBytes(slice);
      }
      results.push(text);
    }
    return results;
  }

  /**
   * Constrói o mapa glyphHex -> unicodeChar a partir dos CMaps ToUnicode.
   */
  function parseToUnicodeMaps(streams) {
    const map = {};
    for (const st of streams) {
      if (!st.includes('begincmap') && !st.includes('beginbfchar') && !st.includes('beginbfrange')) {
        continue;
      }
      // beginbfchar
      const bfCharBlocks = st.match(/beginbfchar[\s\S]*?endbfchar/g) || [];
      for (const blk of bfCharBlocks) {
        const re = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
        let m;
        while ((m = re.exec(blk)) !== null) {
          const src = m[1].toUpperCase();
          const dstCode = parseInt(m[2], 16);
          if (!Number.isNaN(dstCode)) {
            map[src] = String.fromCodePoint(dstCode);
          }
        }
      }
      // beginbfrange
      const bfRangeBlocks = st.match(/beginbfrange[\s\S]*?endbfrange/g) || [];
      for (const blk of bfRangeBlocks) {
        const re = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
        let m;
        while ((m = re.exec(blk)) !== null) {
          const start = parseInt(m[1], 16);
          const end = parseInt(m[2], 16);
          let dst = parseInt(m[3], 16);
          const padLen = m[1].length;
          for (let code = start; code <= end; code++, dst++) {
            const hexKey = code.toString(16).toUpperCase().padStart(padLen, '0');
            map[hexKey] = String.fromCodePoint(dst);
          }
        }
      }
    }
    return map;
  }

  function decodeHexString(hex, cmap) {
    const clean = hex.replace(/\s+/g, '').toUpperCase();
    if (!clean) return '';
    // Tenta 4 dígitos (CIDFont 2 bytes) primeiro; se vazio, 2 dígitos
    let out = '';
    if (clean.length % 4 === 0 && Object.keys(cmap).some((k) => k.length === 4)) {
      for (let i = 0; i < clean.length; i += 4) {
        const k = clean.slice(i, i + 4);
        if (cmap[k] !== undefined) {
          out += cmap[k];
        } else {
          const code = parseInt(k, 16);
          out += code >= 32 ? String.fromCharCode(code) : '';
        }
      }
      return out;
    }
    for (let i = 0; i < clean.length; i += 2) {
      const k = clean.slice(i, i + 2);
      if (cmap[k] !== undefined) {
        out += cmap[k];
      } else {
        out += String.fromCharCode(parseInt(k, 16));
      }
    }
    return out;
  }

  function decodeLiteralString(raw) {
    return raw
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');
  }

  /**
   * Extrai tokens de texto posicionados { x, y, text } dos streams de conteúdo PDF.
   */
  function extractPositionedItems(streams, cmap) {
    const items = [];
    for (const st of streams) {
      if (!st.includes('BT') || (!st.includes('Tj') && !st.includes('TJ'))) continue;

      const btBlocks = st.match(/\bBT\b[\s\S]*?\bET\b/g) || [];
      for (const blk of btBlocks) {
        let curX = 0;
        let curY = 0;

        // Captura Td, Tm, Tj, TJ na ordem em que aparecem
        const tokenRe = /(-?[\d.]+)\s+(-?[\d.]+)\s+T[dD]|(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Tm|<([0-9A-Fa-f\s]+)>\s*Tj|\(([^()]*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
        let m;
        while ((m = tokenRe.exec(blk)) !== null) {
          if (m[1] !== undefined) {
            curX += parseFloat(m[1]);
            curY += parseFloat(m[2]);
          } else if (m[7] !== undefined) {
            curX = parseFloat(m[7]);
            curY = parseFloat(m[8]);
          } else if (m[9] !== undefined) {
            const txt = decodeHexString(m[9], cmap);
            if (txt.trim()) items.push({ x: curX, y: curY, text: txt });
          } else if (m[10] !== undefined) {
            const txt = decodeLiteralString(m[10]);
            if (txt.trim()) items.push({ x: curX, y: curY, text: txt });
          } else if (m[11] !== undefined) {
            const arrContent = m[11];
            const innerRe = /<([0-9A-Fa-f\s]+)>|\(([^()]*)\)/g;
            let im;
            let combined = '';
            while ((im = innerRe.exec(arrContent)) !== null) {
              if (im[1] !== undefined) combined += decodeHexString(im[1], cmap);
              else if (im[2] !== undefined) combined += decodeLiteralString(im[2]);
            }
            if (combined.trim()) items.push({ x: curX, y: curY, text: combined });
          }
        }
      }
    }
    return items;
  }

  /**
   * Agrupa itens por linha (tolerância vertical de 2.2pt) e ordena por x.
   */
  function groupItemsIntoRows(items) {
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    for (const it of sorted) {
      // Ignora pipes decorativos isolados '|'
      if (it.text.trim() === '|') continue;
      let target = null;
      for (const r of rows) {
        if (Math.abs(r.y - it.y) <= 2.2) {
          target = r;
          break;
        }
      }
      if (!target) {
        target = { y: it.y, cells: [] };
        rows.push(target);
      }
      target.cells.push(it);
    }
    for (const r of rows) {
      r.cells.sort((a, b) => a.x - b.x);
      r.fullText = r.cells.map((c) => c.text.trim()).join(' ').trim();
    }
    return rows;
  }

  function parseSignedPDFHours(text) {
    if (!text) return null;
    const m = text.match(/(\d{2,3}):(\d{2})\s*\(([^)]+)\)/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const label = m[3].trim().toUpperCase();
    const absMin = h * 60 + min;
    const signedMin = label.includes('PAGAR') ? -absMin : absMin;
    return { minutes: signedMin, label, formatted: `${m[1]}:${m[2]}` };
  }

  /**
   * Faz o parse completo de um PDF de Cartão de Ponto Motiva/Metrô Bahia.
   */
  async function parseTimecardPDF(file) {
    const buf = await file.arrayBuffer();
    const streams = await extractStreams(buf);
    const cmap = parseToUnicodeMaps(streams);
    const items = extractPositionedItems(streams, cmap);

    if (!items.length) {
      throw new Error(`Não foi possível extrair texto do PDF "${file.name}". Verifique se o arquivo é um Cartão de Ponto digital.`);
    }

    const rows = groupItemsIntoRows(items);
    const fullDocText = rows.map((r) => r.fullText).join('\n');

    // Extrair cabeçalho
    const periodMatch = fullDocText.match(/Per[ií]odo:\s*(\d{2}\/\d{2}\/\d{4})\s*[àa]\s*(\d{2}\/\d{2}\/\d{4})/i)
      || fullDocText.match(/(\d{2}\/\d{2}\/\d{4})\s*à\s*(\d{2}\/\d{2}\/\d{4})/);
    const emissionMatch = fullDocText.match(/Data Emiss[ãa]o:\s*(\d{2}\/\d{2}\/\d{4})/i);
    const emissionISO = emissionMatch
      ? emissionMatch[1].split('/').reverse().join('-')
      : '';

    let employeeName = '';
    let chapa = '';
    let ctps = '';
    let role = '';
    let cargo = '';
    let section = '';

    for (const r of rows) {
      if (r.fullText.includes('Seção:')) {
        const secCell = r.cells.find((c) => /\d+\.\d+\.\d+/.test(c.text));
        if (secCell) section = secCell.text.trim();
      }
      // Linha com chapa (5 dígitos) e nome
      const chapaCell = r.cells.find((c) => /^\d{4,6}$/.test(c.text.trim()) && c.x < 100);
      if (chapaCell) {
        chapa = chapaCell.text.trim();
        const nameCell = r.cells.find((c) => c.x >= 110 && c.text.trim().length > 4);
        if (nameCell) employeeName = nameCell.text.trim();
      }
      // Linha com CTPS e Função
      const ctpsCell = r.cells.find((c) => /^\d+\s*-\s*\d+/.test(c.text.trim()) && c.x < 100);
      if (ctpsCell) {
        ctps = ctpsCell.text.trim();
        const otherCells = r.cells.filter((c) => c.x >= 110);
        if (otherCells[0]) role = otherCells[0].text.trim();
        if (otherCells[1]) cargo = otherCells[1].text.trim();
      }
    }

    // Extrair saldos do rodapé (y abaixo das datas)
    // No PDF, os rótulos "Saldo de Horas Anterior:", "Saldo do Período...", "Saldo de Horas Atual:"
    // ficam numa linha logo acima dos valores "008:25 (A COMPENSAR) | 004:44 (A COMPENSAR) | 013:09 (A COMPENSAR)".
    let saldoAnterior = null;
    let saldoPeriodo = null;
    let saldoAtual = null;

    for (let i = 0; i < rows.length; i++) {
      if (rows[i].fullText.includes('Saldo de Horas Anterior')) {
        // Procura nas próximas 2 linhas os 3 blocos (x<200, 200<=x<400, x>=400)
        const candidates = rows.slice(i, i + 3).flatMap((r) => r.cells);
        const balCells = candidates.filter((c) => /\d{2,3}:\d{2}\s*\(/.test(c.text));
        if (balCells.length >= 3) {
          balCells.sort((a, b) => a.x - b.x);
          saldoAnterior = parseSignedPDFHours(balCells[0].text);
          saldoPeriodo = parseSignedPDFHours(balCells[1].text);
          saldoAtual = parseSignedPDFHours(balCells[2].text);
        } else {
          // Caso venha concatenado na mesma célula ou texto
          const matches = [...rows.slice(i, i + 3).map((r) => r.fullText).join(' ').matchAll(/\d{2,3}:\d{2}\s*\([^)]+\)/g)];
          if (matches.length >= 3) {
            saldoAnterior = parseSignedPDFHours(matches[0][0]);
            saldoPeriodo = parseSignedPDFHours(matches[1][0]);
            saldoAtual = parseSignedPDFHours(matches[2][0]);
          }
        }
        break;
      }
    }

    // Extrair linhas diárias: Data dd/mm/yyyy na coluna esquerda (x < 60)
    const dailyRecords = [];
    const dateLineRe = /^(\d{2})\/(\d{2})\/(\d{4})$/;

    for (const r of rows) {
      const dateCell = r.cells.find((c) => dateLineRe.test(c.text.trim()) && c.x < 60);
      if (!dateCell) continue;

      const dm = dateCell.text.trim().match(dateLineRe);
      const isoDate = `${dm[3]}-${dm[2]}-${dm[1]}`;

      // Células de batidas/ocorrências (x entre 85 e 400) e colunas de horas (x >= 400)
      const bodyCells = r.cells.filter((c) => c.x >= 85 && c.x < 405);
      const hourCells = r.cells.filter((c) => c.x >= 405);

      const rawBody = bodyCells.map((c) => c.text.trim()).join(' ').trim();

      // Identifica horas do PDF por faixa de X:
      // Exec (~413-445), Ad.Not (~454-485), Atraso (~491-524), Falta (~530-564), Abono (~570+)
      let pdfExec = '';
      let pdfAdNot = '';
      let pdfAtraso = '';
      let pdfFalta = '';
      let pdfAbono = '';

      for (const hc of hourCells) {
        const val = hc.text.trim();
        if (hc.x < 448) pdfExec = val;
        else if (hc.x < 488) pdfAdNot = val;
        else if (hc.x < 528) pdfAtraso = val;
        else if (hc.x < 568) pdfFalta = val;
        else pdfAbono = val;
      }

      // Remove COMP(00:00 - 23:59) e Folga(00:00 - 23:59) antes de extrair batidas
      const hasComp = /\bCOMP\s*\(/i.test(rawBody);
      const hasFolga = /\bFolga\s*\(/i.test(rawBody);
      let punchSource = rawBody
        .replace(/COMP\s*\([^)]*\)/gi, '')
        .replace(/Folga\s*\([^)]*\)/gi, '')
        .trim();

      // Remove batidas desconsideradas com asterisco (ex: "08:00 *")
      const ignoredPunches = [];
      punchSource = punchSource.replace(/(\d{2}:\d{2})\s*\*/g, (_, t) => {
        ignoredPunches.push(t);
        return '';
      });

      const times = punchSource.match(/\b\d{2}:\d{2}\b/g) || [];
      const obsText = punchSource.replace(/\b\d{2}:\d{2}\b/g, '').replace(/\s+/g, ' ').trim();

      // Classificação automática
      const wdIdx = new Date(Number(dm[3]), Number(dm[2]) - 1, Number(dm[1])).getDay();
      const isWeekend = wdIdx === 0 || wdIdx === 6;

      let tipo = 'Normal';
      if (pdfAbono || /day off|atestado|abono|licen[çc]a|f[ée]rias/i.test(obsText)) {
        tipo = 'Falta Justificada';
      } else if (pdfFalta || /falta compensada/i.test(obsText)) {
        tipo = 'Falta';
      } else if (!isWeekend && times.length === 0 && !hasComp && !hasFolga && obsText.length > 0) {
        // Texto em dia útil sem batida (ex: Finados, Dia do Trabalho, Corpus Christi, São João...)
        tipo = 'Feriado';
      } else if (!isWeekend && times.length === 0 && (hasComp || hasFolga)) {
        tipo = 'Folga(DSR)';
      } else if (isWeekend && times.length === 0 && obsText.length > 0 && !hasComp && !hasFolga) {
        tipo = 'Feriado';
      }

      // Nota se só havia batida ignorada com * (ex: 30/11 08:41 *) ou se é dia futuro pós-emissão sem dados
      const isFutureEmpty = Boolean(
        emissionISO && isoDate > emissionISO && !isWeekend && times.length === 0 && !obsText && !pdfFalta && !pdfAbono
      );
      if (isFutureEmpty) continue;

      let obsFinal = obsText;
      if (ignoredPunches.length > 0) {
        const ignNote = `Batida desconsiderada PDF: ${ignoredPunches.join(', ')}*`;
        obsFinal = obsFinal ? `${obsFinal} | ${ignNote}` : ignNote;
      }

      dailyRecords.push({
        date: isoDate,
        tipo,
        ent1: times[0] || '',
        sai1: times[1] || '',
        ent2: times[2] || '',
        sai2: times[3] || '',
        ent3: times[4] || '',
        sai3: times[5] || '',
        ent4: times[6] || '',
        sai4: times[7] || '',
        ent5: times[8] || '',
        sai5: times[9] || '',
        acao: 'Banco de horas',
        obs: obsFinal,
        pdfRef: {
          exec: pdfExec,
          adNot: pdfAdNot,
          atraso: pdfAtraso,
          falta: pdfFalta,
          abono: pdfAbono,
          incomplete: ignoredPunches.length > 0 && times.length === 0
        }
      });
    }

    return {
      fileName: file.name,
      employeeName,
      chapa,
      ctps,
      role,
      cargo,
      section,
      periodStart: periodMatch ? periodMatch[1] : '',
      periodEnd: periodMatch ? periodMatch[2] : '',
      emissionDate: emissionMatch ? emissionMatch[1] : '',
      saldoAnterior,
      saldoPeriodo,
      saldoAtual,
      records: dailyRecords
    };
  }

  global.PdfTimecardParser = {
    parseTimecardPDF
  };
})(window);
