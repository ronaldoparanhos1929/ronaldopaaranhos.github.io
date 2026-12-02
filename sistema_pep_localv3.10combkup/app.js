/* ==========================================================================
   Gestão de PEP & Transferência de Ativo — versão web
   Painel de imobilizados (ativo_fixo + andamento) e tratamento de itens.
   Tudo roda no navegador: as planilhas não saem do seu computador.
   ========================================================================== */
(() => {
'use strict';

/* ------------------------------ utilidades ------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const tick = () => new Promise(res => setTimeout(res, 20));
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt = n => nf2.format(Number(n) || 0);
const cents = n => Math.round((Number(n) || 0) * 100);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
const p2 = n => String(n).padStart(2, '0');

// Texto normalizado para comparar chaves: número e texto viram a mesma string
function chave(v) {
  if (v == null) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  return String(v).trim();
}
const textoUp = v => chave(v).toUpperCase();
const primeiro = (...xs) => { for (const x of xs) { const s = chave(x); if (s) return s; } return ''; };

function parseNumBR(s) {
  s = String(s ?? '').trim().replace(/\s|R\$/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : (typeof v === 'string' ? (parseNumBR(v) || 0) : 0);

function dataISO(v) {
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${p2(d.m)}-${p2(d.d)}`;
  }
  if (typeof v === 'string') {
    const t = v.trim();
    let m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return `${m[3]}-${p2(m[2])}-${p2(m[1])}`;
    m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  }
  return '';
}
const dataBR = iso => iso ? iso.split('-').reverse().join('/') : '';

const store = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* sem armazenamento */ } },
  keys(prefix) { try { return Object.keys(localStorage).filter(k => k.startsWith(prefix)); } catch (e) { return []; } },
};

/* ------------------------------ estado ------------------------------ */
const CFG_PADRAO = { vaModulo: false, termosIgnorados: '', ccResp: '28002300', local: 'PPI' };
const estado = {
  base: null,                          // dados processados (painel + itens por imobilizado)
  arquivos: { ativo: null, andamento: null },
  ordem: { campo: 'data', dir: -1 },
  filtro: '',
  sel: null,                           // imobilizado selecionado no painel
  salvos: new Set(),                   // imobilizados com tratamento salvo
  cfg: Object.assign({}, CFG_PADRAO, store.get('pep.cfg') || {}),
};
let T = null;                          // tratamento aberto
let idSeq = 1;
const novoId = () => 'r' + (idSeq++);

/* ------------------------------ avisos ------------------------------ */
let toastTimer = null;
function toast(msg, tipo = 'info') {
  const el = $('#toast');
  el.textContent = msg;
  el.dataset.tipo = tipo;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, tipo === 'erro' ? 9000 : 4500);
}
function status(msg, tipo = '') {
  const el = $('#carga-status');
  el.textContent = msg;
  el.dataset.tipo = tipo;
}
function confirmar(titulo, texto, rotuloOk = 'Confirmar') {
  return new Promise(res => {
    const m = $('#modal');
    $('#modal-titulo').textContent = titulo;
    $('#modal-texto').textContent = texto;
    const ok = $('#modal-ok'), no = $('#modal-cancelar');
    ok.textContent = rotuloOk;
    m.hidden = false;
    ok.focus();
    const fim = v => { m.hidden = true; ok.onclick = no.onclick = null; m.onkeydown = null; res(v); };
    ok.onclick = () => fim(true);
    no.onclick = () => fim(false);
    m.onkeydown = e => { if (e.key === 'Escape') fim(false); };
  });
}

/* ------------------------------ leitura de planilhas ------------------------------ */
async function lerAba(file, nomesPreferidos) {
  const buf = await file.arrayBuffer();
  await tick();
  const meta = XLSX.read(buf, { type: 'array', bookSheets: true });
  const nome = nomesPreferidos.find(n => meta.SheetNames.includes(n)) || meta.SheetNames[0];
  await tick();
  const wb = XLSX.read(buf, { type: 'array', sheets: [nome], dense: true, cellStyles: false, cellFormula: false, cellHTML: false, cellNF: false, cellText: false });
  return { ws: wb.Sheets[nome], nome };
}

// Leitor de células que funciona com planilha densa (array) ou esparsa (objeto)
function criarLeitor(ws) {
  const ref = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
  const data = ws['!data'] || (Array.isArray(ws) ? ws : null);
  const val = c => (c && c.t !== 'e') ? c.v : undefined;
  const get = data
    ? (r, c) => { const row = data[r]; return val(row && row[c]); }
    : (r, c) => val(ws[XLSX.utils.encode_cell({ r, c })]);
  return { get, r0: ref.s.r, r1: ref.e.r, c0: ref.s.c, c1: ref.e.c };
}

/* ---------- ativo_fixo: filtra ANDAMENTO + LIBERADO e define o objeto (Ordem/PEP) ---------- */
function processarAtivo(ws) {
  const L = criarLeitor(ws);
  const H = {};
  for (let c = L.c0; c <= L.c1; c++) {
    const k = norm(L.get(L.r0, c));
    if (k && !(k in H)) H[k] = c;
  }
  const col = n => {
    const k = norm(n);
    if (!(k in H)) throw new Error(`Coluna "${n}" não encontrada no cabeçalho (linha 1) da planilha de ativo fixo.`);
    return H[k];
  };
  const opc = n => { const k = norm(n); return k in H ? H[k] : -1; };
  const c = {
    emp: col('Empresa'), imob: col('Imobilizado'), den: col('Denominação do imobilizado'),
    den2: col('Denominação do imobilizado (2)'), cls: col('Classe'), ord: col('Ord.invest'),
    pep: col('ElementoPEP'), v01: col('Val. Aquis. 01'), v55: col('Val. Aquis. 55'),
    st: col('Status (2)'), tp: col('Tipo de Classe'),
  };
  const cCC = opc('Centro cst'), cResp = opc('CCtsResp'), cLoc = opc('Localiz.');

  const mapa = new Map();
  const listas = { classes: new Set(), ccDep: new Set(), ccResp: new Set(), locais: new Set() };
  let lidas = 0;
  for (let r = L.r0 + 1; r <= L.r1; r++) {
    const imob = chave(L.get(r, c.imob));
    if (!imob) continue;
    lidas++;
    const cl = chave(L.get(r, c.cls));
    if (cl) listas.classes.add(cl);
    if (cCC >= 0) { const v = chave(L.get(r, cCC)); if (v) listas.ccDep.add(v); }
    if (cResp >= 0) { const v = chave(L.get(r, cResp)); if (v) listas.ccResp.add(v); }
    if (cLoc >= 0) { const v = chave(L.get(r, cLoc)); if (v) listas.locais.add(v); }

    if (textoUp(L.get(r, c.tp)) !== 'ANDAMENTO' || textoUp(L.get(r, c.st)) !== 'LIBERADO') continue;
    // união de Ord.invest e ElementoPEP
    const objeto = primeiro(L.get(r, c.ord), L.get(r, c.pep));
    if (!objeto || mapa.has(imob)) continue;
    mapa.set(imob, {
      empresa: chave(L.get(r, c.emp)), imob, denom: chave(L.get(r, c.den)), denom2: chave(L.get(r, c.den2)),
      classe: cl, objeto, va01: num(L.get(r, c.v01)), va55: num(L.get(r, c.v55)),
    });
  }
  const ord = s => Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  return {
    mapa, lidas,
    listas: { classes: ord(listas.classes), ccDep: ord(listas.ccDep), ccResp: ord(listas.ccResp), locais: ord(listas.locais) },
  };
}

/* ---------- andamento_controle_fisico ----------
   Painel: só linhas LIBERADO (como o mod_01). Tratamento: todas as linhas do imobilizado, como o
   mod_02 (que não filtra por status). Assim o saldo oficial bate com a linha de subtotal do andamento. */
function processarAndamento(ws, mapaAtivo) {
  const L = criarLeitor(ws);
  const g = (r, pos) => L.get(r, L.c0 + pos - 1);
  const itens = {};
  let vinculadas = 0;
  for (let r = L.r0 + 1; r <= L.r1; r++) {
    const imob = chave(g(r, 13));
    if (!imob || !mapaAtivo.has(imob)) continue;      // subtotais (imobilizado vazio) ficam de fora
    const lib = textoUp(g(r, 4)) === 'LIBERADO';      // Status Atual
    if (lib) vinculadas++;
    (itens[imob] = itens[imob] || []).push({
      lib, origem: chave(g(r, 2)), den: chave(g(r, 9)), cls: chave(g(r, 12)), cc: chave(g(r, 17)),
      saldo: num(g(r, 20)), data: dataISO(g(r, 24)), docref: chave(g(r, 25)),
      pedido: chave(g(r, 26)), item: chave(g(r, 27)), denPed: chave(g(r, 28)),
      txtLanc: chave(g(r, 29)), txtPed: chave(g(r, 30)),
    });
  }
  return { itens, vinculadas };
}

function montarBase(ativo, and, arquivos) {
  const painel = [], itens = {}, meta = {};
  let saldoTotal = 0;
  // Como no mod_01: UMA linha por imobilizado do ativo_fixo (ANDAMENTO + LIBERADO), mesmo os que não
  // têm linha LIBERADO no andamento (aparecem como "IMOBILIZADO NÃO ENCONTRADO NA BASE ANDAMENTO").
  let faltantes = 0;
  for (const [imob, a] of ativo.mapa) {
    const linhas = and.itens[imob] || [];
    const lib = linhas.filter(x => x.lib);
    let c = 0, data = '';
    for (const it of lib) { c += cents(it.saldo); if (it.data && it.data > data) data = it.data; }
    const achou = lib.length > 0;
    if (!achou) faltantes++;
    painel.push({ imob, objeto: a.objeto, classe: a.classe, denom: a.denom, qtd: lib.length, saldo: c / 100, data, achou });
    saldoTotal += c;
    if (achou) itens[imob] = linhas;
    meta[imob] = { objeto: a.objeto, classe: a.classe, denom: a.denom, empresa: a.empresa };
  }
  return {
    versao: 3, faltantes,
    carregadoEm: new Date().toISOString(),
    arquivos,
    ativoFiltrados: ativo.mapa.size,
    linhasVinculadas: and.vinculadas,
    saldoTotal: saldoTotal / 100,
    panel: painel, itens, meta, listas: ativo.listas,
  };
}

async function carregarBase() {
  const { ativo, andamento } = estado.arquivos;
  if (!ativo || !andamento) return;
  const btn = $('#btn-carregar');
  btn.disabled = true;
  try {
    status('Lendo o ativo fixo (arquivo grande, pode levar alguns segundos)…', 'busy');
    await tick();
    const a = await lerAba(ativo, ['Planilha1']);
    status(`Filtrando a aba "${a.nome}"…`, 'busy');
    await tick();
    const resAtivo = processarAtivo(a.ws);
    if (!resAtivo.mapa.size) throw new Error('Nenhum imobilizado com Tipo de Classe = ANDAMENTO e Status (2) = LIBERADO foi encontrado no ativo fixo.');

    status('Lendo o andamento do controle físico…', 'busy');
    await tick();
    const b = await lerAba(andamento, ['Andamento']);
    const resAnd = processarAndamento(b.ws, resAtivo.mapa);
    if (!resAnd.vinculadas) throw new Error(`Nenhuma linha LIBERADO do andamento foi encontrada para os ${resAtivo.mapa.size} imobilizados do ativo fixo.`);

    estado.base = montarBase(resAtivo, resAnd, { ativo: ativo.name, andamento: andamento.name });
    estado.sel = null;
    const salvou = store.set('pep.base.v3', estado.base);
    renderListas(); renderImobsLista();
    renderPainel();
    status(`Base carregada: ${estado.base.panel.length} imobilizados, ${estado.base.linhasVinculadas} linhas do andamento.` +
      (salvou ? '' : ' (Não foi possível guardar a base neste navegador; ao fechar, será preciso carregar de novo.)'), 'ok');
  } catch (e) {
    console.error(e);
    status('Erro ao carregar a base: ' + (e.message || e), 'erro');
  } finally {
    btn.disabled = !(estado.arquivos.ativo && estado.arquivos.andamento);
  }
}

/* ------------------------------ painel ------------------------------ */
const AUX_VAZIO = () => ({ classes: [], locais: [], centrosDeprec: [], centrosResp: [] });
const auxPadrao = () => Object.assign(AUX_VAZIO(), JSON.parse(JSON.stringify(window.DADOS_AUXILIARES_PADRAO || {})));
const auxValido = o => o && typeof o === 'object' && ['classes', 'locais', 'centrosDeprec', 'centrosResp'].every(k => Array.isArray(o[k]));
const AUX = (() => { const salvo = store.get('pep.aux.v1'); return auxValido(salvo) ? salvo : auxPadrao(); })();
const salvarAux = () => store.set('pep.aux.v1', AUX);
const limpa = s => String(s ?? '').replace(/\u00a0/g, ' ').trim();
function renderListas() {
  const b = estado.base, L = (b && b.listas) || {};
  const tipo = estado.cfg.tipoCC || 'CUSTO';
  const mescla = (aux, extra) => { const m = new Map(aux); for (const v of extra || []) if (!m.has(v)) m.set(v, 'do ativo fixo'); return [...m]; };
  const fill = (id, itens) => { $(id).innerHTML = itens.map(([v, d]) => `<option value="${esc(v)}">${esc(d || '')}</option>`).join(''); };
  fill('#dl-classes', mescla(AUX.classes.filter(c => limpa(c.codigo)).map(c => [limpa(c.codigo), limpa(c.descricao)]), L.classes));
  fill('#dl-ccdep', mescla(AUX.centrosDeprec.filter(c => c.tipo === tipo && limpa(c.codigo)).map(c => [limpa(c.codigo), limpa(c.texto_breve || c.descricao)]), L.ccDep));
  fill('#dl-ccresp', mescla(AUX.centrosResp.filter(c => limpa(c.codigo)).map(c => [limpa(c.codigo), limpa(c.descricao)]), L.ccResp));
  fill('#dl-locais', mescla(AUX.locais.filter(c => limpa(c.sigla)).map(c => [limpa(c.sigla), limpa(c.nome)]), L.locais));
}

const CAD = {
  classes: { tb: '#cad-classes', chave: 'codigo', rot: 'classe', cols: [['codigo', 'mono'], ['descricao'], ['digito', 'curto']], nova: { codigo: '', descricao: '', digito: '' } },
  locais: { tb: '#cad-locais', chave: 'sigla', rot: 'local', cols: [['sigla', 'mono'], ['nome']], nova: { sigla: '', nome: '' } },
  centrosDeprec: { tb: '#cad-dep', chave: 'codigo', rot: 'centro de depreciação', cols: [['codigo', 'mono'], ['tipo', 'tipo'], ['texto_breve']], nova: { tipo: 'CUSTO', codigo: '', texto_breve: '', descricao: '', ordem_interna: '' } },
  centrosResp: { tb: '#cad-resp', chave: 'codigo', rot: 'centro de responsabilidade', cols: [['codigo', 'mono'], ['descricao'], ['area']], nova: { codigo: '', descricao: '', gestor: '', area: '', tipo: '' } },
};
const cadBusca = () => norm($('#cad-filtro').value);
function renderCadastros(foco) {
  const f = cadBusca();
  let total = 0;
  for (const [nome, cfg] of Object.entries(CAD)) {
    const linhas = [];
    AUX[nome].forEach((r, i) => {
      const novaVazia = !limpa(r[cfg.chave]);
      const txt = norm(cfg.cols.map(([k]) => limpa(r[k] ?? (k === 'texto_breve' ? r.descricao : ''))).join(' '));
      if (f && !txt.includes(f) && !novaVazia) return;
      const tds = cfg.cols.map(([k, tipo]) => {
        const v = limpa(r[k] ?? (k === 'texto_breve' ? r.descricao : ''));
        if (tipo === 'tipo') return `<td><select class="cad-in" data-cad="${nome}" data-i="${i}" data-k="${k}"><option${v === 'CUSTO' ? ' selected' : ''}>CUSTO</option><option${v === 'DESPESA' ? ' selected' : ''}>DESPESA</option></select></td>`;
        return `<td><input class="cad-in ${tipo === 'mono' ? 'mono' : ''}" data-cad="${nome}" data-i="${i}" data-k="${k}" value="${esc(v)}" autocomplete="off" spellcheck="false"></td>`;
      }).join('');
      linhas.push(`<tr class="${novaVazia ? 'nova' : ''}">${tds}<td class="c-c"><button type="button" class="btn-lixo" data-cad-del="${nome}" data-i="${i}" title="Excluir" aria-label="Excluir linha">🗑️</button></td></tr>`);
    });
    $(cfg.tb).innerHTML = linhas.join('') || `<tr><td class="vazio-linha" colspan="${cfg.cols.length + 1}">Nada encontrado.</td></tr>`;
    total += linhas.length;
    const cont = $(`[data-cad-cont="${nome}"]`); if (cont) cont.textContent = `${AUX[nome].length} cadastrados`;
  }
  $('#cad-contagem').textContent = total.toLocaleString('pt-BR') + ' exibidos';
  if (foco) { const el = $(`${CAD[foco].tb} tr.nova input`); if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus(); } }
}

function aoEditarCadastro(el) {
  const { cad, i, k } = el.dataset; const cfg = CAD[cad]; const r = AUX[cad][Number(i)];
  if (!r) return;
  let v = el.value.trim();
  if (k === cfg.chave) {
    v = v.toUpperCase().replace(/\s+/g, '');
    el.value = v;
    if (v && AUX[cad].some((o, j) => j !== Number(i) && limpa(o[cfg.chave]).toUpperCase() === v)) {
      toast(`Já existe ${cfg.rot} com o código ${v}. Corrija para evitar duplicidade.`, 'aviso');
    }
  }
  r[k] = v;
  if (k === 'texto_breve') r.descricao = r.descricao || v;
  el.closest('tr').classList.toggle('nova', !limpa(r[cfg.chave]));
  salvarAux(); renderListas();
}
function adicionarCadastro(nome) {
  $('#cad-filtro').value = '';
  AUX[nome].unshift(Object.assign({}, CAD[nome].nova));
  salvarAux(); renderCadastros(nome);
  toast('Preencha o código e a descrição na linha em destaque.', 'info');
}
async function excluirCadastro(nome, i) {
  const r = AUX[nome][i]; if (!r) return;
  const cfg = CAD[nome], cod = limpa(r[cfg.chave]);
  if (cod && !await confirmar('Excluir cadastro', `Excluir ${cfg.rot} ${cod}? Tratamentos já salvos que usam esse código não são alterados.`, 'Excluir')) return;
  AUX[nome].splice(i, 1);
  salvarAux(); renderListas(); renderCadastros();
  toast('Cadastro excluído.', 'ok');
}
async function exportarCadastros() {
  await baixarArquivo('cadastros_auxiliares.json', JSON.stringify(AUX, null, 2));
}
async function importarCadastros(file) {
  try {
    const o = JSON.parse(await file.text());
    if (!auxValido(o)) throw new Error('arquivo sem classes, locais, centrosDeprec e centrosResp');
    if (!await confirmar('Importar cadastros', 'Substituir os cadastros atuais pelos do arquivo?', 'Substituir')) return;
    Object.assign(AUX, o); salvarAux(); renderListas(); renderCadastros();
    toast('Cadastros importados.', 'ok');
  } catch (e) { toast('Não foi possível importar: ' + (e.message || e), 'erro'); }
}
async function restaurarCadastros() {
  if (!await confirmar('Restaurar padrão', 'Descartar todas as suas alterações e voltar aos cadastros originais do sistema?', 'Restaurar')) return;
  Object.assign(AUX, auxPadrao()); store.del('pep.aux.v1'); renderListas(); renderCadastros();
  toast('Cadastros originais restaurados.', 'ok');
}

function linhasPainel() {
  if (!estado.base) return [];
  const f = norm(estado.filtro);
  const { campo, dir } = estado.ordem;
  const fs = estado.filtroSit || '', fp = estado.filtroPessoa || '';
  const rows = estado.base.panel.filter(p => (!f || norm(`${p.objeto} ${p.imob} ${p.classe} ${p.denom || ''}`).includes(f)) && (!fs && !fp || combinaSituacao(p, fs, fp)));
  const texto = ['objeto', 'classe', 'imob', 'denom'].includes(campo);
  rows.sort((a, b) => {
    const x = a[campo], y = b[campo];
    if (texto) return dir * String(x).localeCompare(String(y), 'pt-BR', { numeric: true });
    if (x === y) return 0;
    if (x === '' || x == null) return 1;      // vazios sempre por último
    if (y === '' || y == null) return -1;
    return dir * (x < y ? -1 : 1);
  });
  return rows;
}

const tipoObjeto = o => /^\d+$/.test(o) ? 'Ordem' : 'PEP';

function renderPainel() {
  const b = estado.base;
  const vazio = $('#painel-vazio'), corpo = $('#painel-corpo');
  vazio.hidden = !!b; corpo.hidden = !b;
  if (!b) return;

  $('#resumo-imobs').textContent = b.panel.length.toLocaleString('pt-BR');
  $('#resumo-linhas').textContent = b.linhasVinculadas.toLocaleString('pt-BR');
  $('#resumo-saldo').textContent = fmt(b.saldoTotal);
  $('#resumo-falt').textContent = (b.faltantes || 0).toLocaleString('pt-BR');
  $('#resumo-fonte').textContent = `${b.arquivos.ativo} · ${b.arquivos.andamento} · ${new Date(b.carregadoEm).toLocaleString('pt-BR')}`;

  const rows = linhasPainel();
  $('#tb-painel').innerHTML = rows.map((p, i) => {
    const emTrat = estado.salvos.has(p.imob);
    return `<tr data-imob="${esc(p.imob)}" class="${p.imob === estado.sel ? 'sel' : ''}">
      <td class="c-num">${i + 1}</td>
      <td><span class="tag tag-${tipoObjeto(p.objeto) === 'PEP' ? 'pep' : 'ordem'}">${tipoObjeto(p.objeto)}</span><span class="mono">${esc(p.objeto)}</span></td>
      <td class="c-r">${p.qtd}</td>
      <td class="c-r mono ${p.saldo < 0 ? 'neg' : ''}">${fmt(p.saldo)}</td>
      <td class="c-c">${esc(dataBR(p.data))}</td>
      <td>${p.achou ? pillSituacao(p.imob, emTrat) : '<span class="pill pill-neg">IMOBILIZADO NÃO ENCONTRADO NA BASE ANDAMENTO</span>'}</td>
      <td class="mono">${esc(p.classe)}</td>
      <td class="mono">${esc(p.imob)}</td>
      <td>${esc(p.denom || '')}</td>
      <td>${seloChamado(p.imob)}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="10" class="vazio-linha">Nenhum imobilizado encontrado para esse filtro.</td></tr>`;

  $$('#painel-corpo th[data-ord]').forEach(th => {
    const ativo = th.dataset.ord === estado.ordem.campo;
    th.setAttribute('aria-sort', ativo ? (estado.ordem.dir < 0 ? 'descending' : 'ascending') : 'none');
  });
  { const sp = $('#filtro-pessoa'); const pess = [...new Set(SH.pessoas.concat(usuarioAtual() || []))]; const atual = estado.filtroPessoa || ''; sp.innerHTML = '<option value="">Todas as pessoas</option>' + pess.map(n => `<option${n === atual ? ' selected' : ''}>${esc(n)}</option>`).join(''); }
  $('#btn-abrir').disabled = !estado.sel;
  atualizarCasca();
  $('#painel-contagem').textContent = `${rows.length} de ${b.panel.length} imobilizados`;
}

function ordenarPor(campo, dir) {
  if (dir == null) dir = (estado.ordem.campo === campo) ? -estado.ordem.dir : (campo === 'data' || campo === 'saldo' || campo === 'qtd' ? -1 : 1);
  estado.ordem = { campo, dir };
  renderPainel();
}

/* ------------------------------ tratamento: colunas ------------------------------ */
const COLS = [
  { k: 'ord', h: 'ORD', t: 'ord' },
  { k: 'ativo', h: 'ATIVO EM ANDAMENTO', t: 'text', mono: true },
  { k: 'bem', h: 'BEM PRINCIPAL', t: 'select', opts: ['', 'X', 'INC', 'VAL'] },
  { k: 'classe', h: 'CLASSE DO IMOBILIZADO', t: 'text', list: 'dl-classes', mono: true },
  { k: 'nPrinc', h: 'Nº PRINCIPAL DO IMOBILIZADO', t: 'text', list: 'dl-princ', mono: true },
  { k: 'qtd', h: 'QUANTIDADE', t: 'int' },
  { k: 'valor', h: 'VALOR', t: 'money' },
  { k: 'pedido', h: 'NÚM. PEDIDO', t: 'text', mono: true },
  { k: 'item', h: 'ITEM', t: 'text', mono: true },
  { k: 'denom', h: 'DENOMINAÇÃO DO IMOBILIZADO', t: 'text', wide: true },
  { k: 'nf', h: 'DENOMINAÇÃO (NF. FORNECEDOR.PEDIDO)', t: 'text', wide: true },
  { k: 'serie', h: 'Nº DE SÉRIE', t: 'text' },
  { k: 'patrim', h: 'Nº PATRIM.', t: 'text', mono: true },
  { k: 'ccDep', h: 'C.C. DEPREC.', t: 'text', list: 'dl-ccdep', mono: true },
  { k: 'ccResp', h: 'C.C. RESP.', t: 'text', list: 'dl-ccresp', mono: true },
  { k: 'centro', h: 'CENTRO', t: 'select', opts: ['MB01', '2800'] },
  { k: 'local', h: 'LOCALIZAÇÃO', t: 'text', list: 'dl-locais' },
  { k: 'placa', h: 'PLACA', t: 'text', mono: true },
  { k: 'tipo', h: 'TIPO', t: 'select', opts: ['MATERIAL', 'SERVIÇO'] },
  { k: 'data', h: 'DATA LANÇAMENTO', t: 'text', mono: true },
];

/* ---------- regras de descarte e de montagem dos itens (porta do mod_02) ---------- */
function itemIgnorado(r) {
  // Lançamentos auxiliares começam com "." (ex.: ". ATIVO ESPELHO", ". CAPIT. MÃO DE OBRA")
  const nome = primeiro(r.txtPed, r.den, r.txtLanc, r.denPed);
  const nf = primeiro(r.txtLanc, r.denPed, r.docref);
  if (nome.startsWith('.') || nf.startsWith('.')) return true;
  const termos = String(estado.cfg.termosIgnorados || '').split('|').map(t => t.trim().toUpperCase()).filter(Boolean);
  const txt = (nome + ' ' + nf).toUpperCase();
  return termos.some(t => txt.includes(t));
}

function montarItens(imob) {
  const ls = estado.base.itens[imob] || [];
  const meta = estado.base.meta[imob] || {};
  let oficial = 0, ignorados = 0, valorIgnorado = 0, clsPad = '', ccPad = '';
  const kept = [];
  for (const r of ls) {
    oficial += cents(r.saldo);
    if (itemIgnorado(r)) { ignorados++; valorIgnorado += cents(r.saldo); continue; }
    kept.push(r);
    if (!clsPad && r.cls) clsPad = r.cls;
    if (!ccPad && r.cc) ccPad = r.cc;
  }
  const rows = kept.map((r, i) => {
    const nf = primeiro(r.txtLanc, r.denPed, r.docref);
    const nome = (r.txtPed || r.den || nf).toUpperCase();
    const servico = !r.pedido || nome.includes('MÃO DE OBRA') || nome.includes('SERVIÇO') || nome.includes('CAPIT.');
    return {
      _id: novoId(), ord: String(i + 1), ativo: imob, bem: '', classe: r.cls || clsPad || meta.classe || '', nPrinc: '',
      qtd: 1, valor: Math.round(r.saldo * 100) / 100, pedido: r.pedido, item: r.item, denom: nome, nf, serie: '', patrim: '',
      ccDep: r.cc || ccPad, ccResp: '', centro: 'MB01', local: '', placa: '', tipo: servico ? 'SERVIÇO' : 'MATERIAL',
      data: dataBR(r.data),
    };
  });
  const geral = {
    classe: clsPad || meta.classe || '', ativo: imob, ccDep: ccPad,
    ccResp: estado.cfg.ccResp || '28002300', local: estado.cfg.local || 'PPI',
  };
  rows.forEach(r => { r.ccResp = geral.ccResp; r.local = geral.local; });
  return { geral, oficial: oficial / 100, rows, ignorados, valorIgnorado: valorIgnorado / 100 };
}

/* ------------------------------ tratamento: abrir / salvar ------------------------------ */
async function abrirTratamento(imob, recarregar = false) {
  if (!estado.base) return;
  const sit = situacaoDe(imob);
  if (sit && sit.usuario && sit.usuario !== usuarioAtual() && !store.get('pep.trat.v1.' + imob)) {
    const quando = new Date(sit.em).toLocaleString('pt-BR');
    if (!await confirmar('Outra pessoa já atuou aqui', `${sit.usuario} marcou este imobilizado como "${sit.estado}" em ${quando}. Abrir mesmo assim? O seu tratamento será independente do dela.`, 'Abrir mesmo assim')) return;
  }
  salvarAgora();
  const p = estado.base.panel.find(x => x.imob === imob);
  if (!p) return;
  if (!p.achou) { toast('Imobilizado não encontrado na base do andamento: não há itens para tratar.', 'aviso'); return; }
  let dados = recarregar ? null : store.get('pep.trat.v1.' + imob);
  let restaurado = !!dados;
  if (!dados) dados = montarItens(imob);
  if (!restaurado) {
    // oficial/ignorados sempre refletem o andamento carregado
  } else {
    const m = montarItens(imob);
    dados.oficial = m.oficial; dados.ignorados = m.ignorados; dados.valorIgnorado = m.valorIgnorado;
  }
  dados.rows.forEach(r => { r._id = novoId(); });
  T = {
    imob, objeto: p.objeto, geral: dados.geral, oficial: dados.oficial,
    ignorados: dados.ignorados || 0, valorIgnorado: dados.valorIgnorado || 0,
    rows: dados.rows, sel: new Set(), ancora: null, restaurado,
  };
  estado.sel = imob;
  if (location.hash !== '#tratamento') location.hash = 'tratamento'; else mostrarView();
  renderTratamento();
}

let saveTimer = null;
function gravarTratamento() {
  if (!T) return;
  const rows = T.rows.map(({ _id, ...r }) => r);
  if (store.set('pep.trat.v1.' + T.imob, { geral: T.geral, rows })) {
    estado.salvos.add(T.imob);
    const m = tratMeta[T.imob];
    if (!m || m.estado === 'Descartado' || m.usuario !== usuarioAtual()) marcarTrat(T.imob, 'Em tratamento', { itens: rows.length, soma: rows.reduce((t, r) => t + (Number(r.valor) || 0), 0), acao: 'Iniciou o tratamento' });
    else { m.em = agoraISO(); m.itens = rows.length; m.soma = rows.reduce((t, r) => t + (Number(r.valor) || 0), 0); store.set('pep.trat.meta.v1', tratMeta); shAgendar(); }
    if (estado.formSel) estado.formSel.add(T.imob);
    atualizarCasca();
    $('#trat-salvo').textContent = 'Salvo neste navegador ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
}
function salvarTratamento() {
  if (!T) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; gravarTratamento(); }, 350);
}
// Grava na hora o que estiver pendente (ao sair da tela, trocar de imobilizado ou fechar a página)
function salvarAgora() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; gravarTratamento(); }
}

/* ------------------------------ tratamento: tela ------------------------------ */
function cabecalhoTrat() {
  return COLS.map(c => {
    const o = estado.ordTrat && estado.ordTrat.k === c.k ? estado.ordTrat.dir : 0;
    return `<th class="${c.wide ? 'w-wide' : ''} th-${c.k} th-ord-click" data-ordenar="${c.k}" title="Clique para ordenar e renumerar o ORD (clique de novo para inverter)">${esc(c.h)}<i class="seta">${o > 0 ? '▲' : o < 0 ? '▼' : ''}</i></th>`;
  }).join('');
}
function renderTratamento() {
  if (!T) return;
  $('#t-objeto').textContent = T.objeto;
  $('#t-objeto-tipo').textContent = tipoObjeto(T.objeto) === 'PEP' ? 'Elemento PEP' : 'Ordem interna';
  $('#t-imob').textContent = T.imob;
  $('#t-oficial').textContent = fmt(T.oficial);
  $('#g-classe').value = T.geral.classe || '';
  $('#g-ativo').value = T.geral.ativo || '';
  $('#g-ccdep').value = T.geral.ccDep || '';
  $('#g-ccresp').value = T.geral.ccResp || '';
  $('#g-local').value = T.geral.local || '';
  $('#g-tipocc').value = estado.cfg.tipoCC || 'CUSTO';
  $('#t-aviso').hidden = !(T.ignorados > 0);
  $('#t-aviso').textContent = T.ignorados > 0
    ? `${T.ignorados} lançamento(s) auxiliar(es) (descrição iniciada por ".") ficaram de fora da tabela, somando ${fmt(T.valorIgnorado)}. O saldo oficial continua incluindo esses valores.`
    : '';
  $('#trat-origem').textContent = T.restaurado ? 'Tratamento restaurado do navegador.' : 'Itens carregados do andamento.';
  $('#cfg-vamodulo').checked = !!estado.cfg.vaModulo;
  $('#cfg-termos').value = estado.cfg.termosIgnorados || '';

  const head = cabecalhoTrat();
  $('#th-trat').innerHTML = head;
  $('#tb-trat').innerHTML = T.rows.map(rowHTML).join('');
  atualizarPrincipais();
  atualizarTotais();
  refreshInputs();
  aplicarFiltroTrat();
}

function rowHTML(r) {
  const tds = COLS.map(c => {
    if (c.t === 'ord') return `<td class="c-ord" data-k="ord" title="Clique para selecionar (Ctrl/Shift para várias)">${esc(r.ord)}</td>`;
    const cls = `in ${c.mono ? 'mono' : ''} ${c.t === 'money' || c.t === 'int' ? 'num' : ''}`;
    if (c.t === 'select') {
      const opts = c.opts.slice();
      if (r[c.k] && !opts.includes(r[c.k])) opts.push(r[c.k]);
      return `<td data-k="${c.k}"><select class="${cls}" data-k="${c.k}">${opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></td>`;
    }
    const list = c.list ? ` list="${c.list}"` : '';
    const mode = c.t === 'money' ? ' inputmode="decimal"' : (c.t === 'int' ? ' inputmode="numeric"' : '');
    return `<td data-k="${c.k}"><input class="${cls}" data-k="${c.k}" type="text"${list}${mode} autocomplete="off" spellcheck="false"></td>`;
  }).join('');
  return `<tr data-id="${r._id}">${tds}</tr>`;
}

// Sincroniza inputs com o modelo sem destruir o foco
function refreshInputs() {
  const porId = new Map(T.rows.map(r => [r._id, r]));
  const vinc = calcularVinculos();
  $$('#tb-trat tr').forEach(tr => {
    const r = porId.get(tr.dataset.id);
    if (!r) return;
    tr.classList.toggle('sel', T.sel.has(r._id));
    tr.classList.toggle('is-val', r.bem === 'VAL');
    tr.classList.toggle('is-x', r.bem === 'X');
    const vi = vinc.get(r._id);
    const tdOrd = tr.querySelector('.c-ord');
    tdOrd.innerHTML = `<b>${esc(r.ord)}</b>` + (vi && vi.selo ? `<small class="selo ${vi.cls}">${esc(vi.selo)}</small>` : '');
    tdOrd.title = vi && vi.dica ? vi.dica : 'Clique para selecionar (Ctrl/Shift para várias)';
    tr.style.setProperty('--g', vi ? vi.cor : 'transparent');
    tr.classList.toggle('no-grupo', !!vi);
    tr.classList.toggle('rel', !!vi && vi.rel);
    tr.classList.toggle('filho', !!vi && vi.filho);
    $$('[data-k]', tr).forEach(el => {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) return;
      const c = COLS.find(x => x.k === el.dataset.k);
      let v = r[c.k];
      if (c.t === 'money') v = fmt(v);
      else if (c.t === 'int') v = String(v ?? '');
      v = v ?? '';
      if (el instanceof HTMLSelectElement && v && ![...el.options].some(o => o.value === v)) el.add(new Option(v, v));
      if (el.value !== String(v) && document.activeElement !== el) el.value = v;
    });
    const tdV = tr.querySelector('td[data-k="valor"]');
    tdV.classList.toggle('neg', cents(r.valor) < 0);
    tr.querySelector('td[data-k="qtd"]').classList.toggle('zero', Number(r.qtd) === 0);
    tr.querySelector('td[data-k="bem"]').dataset.v = r.bem;
  });
}


/* ---------- vínculos: principal -> incorporados / ajustes VAL ---------- */
const CORES_GRUPO = ['#d9822b', '#2f7fd1', '#2e9e6b', '#b04fc4', '#c9433f', '#8a8f1d', '#1f9aa8', '#7a5af5'];
const ehFilho = (r, principais) => String(r.bem).toUpperCase() !== 'X' && String(r.nPrinc ?? '').trim() !== '' && principais.has(String(r.nPrinc).trim());
function calcularVinculos() {
  const out = new Map();
  const principais = new Map();
  T.rows.forEach(r => { if (String(r.bem).toUpperCase() === 'X') principais.set(String(r.ord), r); });
  const grupos = new Map();            // ord do principal -> {pai, filhos:[]}
  let gi = 0;
  for (const [ord, pai] of principais) grupos.set(ord, { pai, filhos: [], cor: CORES_GRUPO[gi++ % CORES_GRUPO.length] });
  for (const r of T.rows) if (ehFilho(r, principais)) grupos.get(String(r.nPrinc).trim()).filhos.push(r);
  for (const [ord, g] of grupos) {
    const vals = g.filhos.filter(f => String(f.bem).toUpperCase() === 'VAL');
    const incs = g.filhos.length - vals.length;
    const somaVal = vals.reduce((t, f) => t + cents(f.valor), 0);
    const partes = [];
    if (incs) partes.push(`${incs} inc.`);
    if (vals.length) partes.push(`${vals.length} VAL ${somaVal > 0 ? '+' : ''}${fmt(somaVal / 100)}`);
    const sel = T.sel.has(g.pai._id) || g.filhos.some(f => T.sel.has(f._id));
    out.set(g.pai._id, { cor: g.cor, cls: 'pai', selo: '★ ' + (partes.join(' · ') || 'principal'), rel: sel, filho: false,
      dica: `Principal ORD ${ord}: ${incs} incorporado(s), ${vals.length} ajuste(s) VAL (soma ${fmt(somaVal / 100)}). Aplicar VAL somará ${fmt(somaVal / 100)} neste item.` });
    for (const f of g.filhos) {
      const isVal = String(f.bem).toUpperCase() === 'VAL';
      out.set(f._id, { cor: g.cor, cls: isVal ? 'val' : 'inc', selo: (isVal ? 'VAL' : 'INC') + ' → ' + ord, rel: sel, filho: true,
        dica: `${isVal ? 'Ajuste de valor' : 'Incorporado'} do principal ORD ${ord} (${g.pai.denom || ''})` });
    }
  }
  // VAL sem principal válido: avisa
  for (const r of T.rows) if (String(r.bem).toUpperCase() === 'VAL' && !out.has(r._id))
    out.set(r._id, { cor: '#c9433f', cls: 'orfa', selo: 'VAL sem principal', rel: false, filho: false, dica: 'Informe em Nº PRINCIPAL o ORD do item principal (X) que receberá este ajuste.' });
  return out;
}

// Reordena: cada principal seguido dos seus incorporados e ajustes VAL
function agruparPorPrincipal() {
  const principais = new Set(T.rows.filter(r => String(r.bem).toUpperCase() === 'X').map(r => String(r.ord)));
  const filhosDe = new Map();
  for (const r of T.rows) if (ehFilho(r, principais)) { const k = String(r.nPrinc).trim(); (filhosDe.get(k) || filhosDe.set(k, []).get(k)).push(r); }
  const novas = [];
  for (const r of T.rows) {
    if (ehFilho(r, principais)) continue;
    novas.push(r);
    if (String(r.bem).toUpperCase() === 'X') for (const f of (filhosDe.get(String(r.ord)) || [])) novas.push(f);
  }
  if (novas.every((r, i) => r === T.rows[i])) return false;
  const mapa = new Map(); novas.forEach((r, i) => mapa.set(String(r.ord), String(i + 1)));
  aplicarOrdem(novas, mapa, new Set());
  return true;
}


/* ---------- ordenar por coluna (renumera o ORD e mantém os vínculos) ---------- */
function ordenarTrat(k) {
  if (!T || T.rows.length < 2) return;
  const c = COLS.find(x => x.k === k); if (!c) return;
  const atual = estado.ordTrat && estado.ordTrat.k === k ? estado.ordTrat.dir : 0;
  const dir = atual === 1 ? -1 : 1;
  const chave = r => {
    if (c.t === 'money') return cents(r.valor);
    if (c.t === 'int' || c.t === 'ord') return Number(r[k]) || 0;
    return norm(String(r[k] ?? ''));
  };
  const numerico = c.t === 'money' || c.t === 'int' || c.t === 'ord';
  const vazio = r => c.t === 'text' || c.t === 'select' ? !String(r[k] ?? '').trim() : false;
  const idx = new Map(T.rows.map((r, i) => [r, i]));
  const novas = T.rows.slice().sort((a, b) => {
    const va = vazio(a), vb = vazio(b);
    if (va !== vb) return va ? 1 : -1;                          // vazios sempre no fim
    const ka = chave(a), kb = chave(b);
    const d = numerico ? ka - kb : ka.localeCompare(kb, 'pt-BR', { numeric: true });
    return d ? d * dir : idx.get(a) - idx.get(b);
  });
  if (novas.every((r, i) => r === T.rows[i])) { estado.ordTrat = { k, dir }; renderTratamento(); return; }
  const mapa = new Map(); novas.forEach((r, i) => mapa.set(String(r.ord), String(i + 1)));
  estado.ordTrat = { k, dir };
  aplicarOrdem(novas, mapa, new Set());
  $('#th-trat').innerHTML = cabecalhoTrat();
  toast(`Ordenado por "${c.h}" (${dir > 0 ? 'crescente' : 'decrescente'}). ORD renumerado; os vínculos com o principal foram mantidos.`, 'ok');
}

/* ---------- substituir em massa ---------- */
const MASSA_CAMPOS = () => COLS.filter(c => c.k !== 'ord');
function massaLinhas(escopo) {
  const termos = (() => { const q = norm($('#t-filtro').value); return q ? q.split(' ') : []; })();
  const tipo = $('#t-filtro-tipo').value;
  const principais = new Set(T.rows.filter(r => String(r.bem).toUpperCase() === 'X').map(r => String(r.ord)));
  if (escopo === 'sel') return T.rows.filter(r => T.sel.has(r._id));
  if (escopo === 'filtro') return T.rows.filter(r => linhaCombina(r, termos, tipo, principais));
  return T.rows.slice();
}
function massaNormalizar(c, txt) {
  let v = String(txt).trim();
  if (c.t === 'money') { if (v === '') return { v: 0 }; const n = parseNumBR(v); if (Number.isNaN(n)) return { erro: 'Valor inválido. Use o formato 1.234,56' }; return { v: Math.round(n * 100) / 100 }; }
  if (c.t === 'int') { if (v === '') return { v: 0 }; const n = parseInt(v, 10); if (!Number.isFinite(n) || n < 0) return { erro: 'Quantidade inválida.' }; return { v: n }; }
  if (c.k === 'bem') v = v.toUpperCase();
  return { v };
}
function massaIgual(c, r, txt) {
  const t = String(txt).trim(); if (t === '') return true;
  if (c.t === 'money') return cents(r.valor) === cents(parseNumBR(t));
  if (c.t === 'int') return Number(r[c.k]) === parseInt(t, 10);
  return norm(String(r[c.k] ?? '')) === norm(t);
}
function massaPrevia() {
  const c = COLS.find(x => x.k === $('#dm-campo').value); if (!c) return;
  const alvo = massaLinhas($('#dm-escopo').value);
  const atual = $('#dm-atual').value, soVazios = $('#dm-vazios').checked;
  const n = alvo.filter(r => (!atual.trim() || massaIgual(c, r, atual)) && (!soVazios || !String(r[c.k] ?? '').trim())).length;
  $('#dm-previa').textContent = `${n} linha(s) serão alteradas, de ${alvo.length} no escopo escolhido.`;
}
function configurarCampoMassa() {
  const c = COLS.find(x => x.k === $('#dm-campo').value); if (!c) return;
  const inp = $('#dm-valor');
  if (c.list) inp.setAttribute('list', c.list); else inp.removeAttribute('list');
  inp.placeholder = c.t === 'select' ? c.opts.filter(Boolean).join(' / ') : c.t === 'money' ? 'ex.: 1.234,56' : '';
  $('#dm-vazios').parentElement.hidden = c.t === 'money' || c.t === 'int';
  massaPrevia();
}
function abrirMassa(campoInicial) {
  if (!T) return;
  const d = $('#dlg-massa'), sel = $('#dm-campo');
  sel.innerHTML = MASSA_CAMPOS().map(c => `<option value="${c.k}">${esc(c.h)}</option>`).join('');
  sel.value = campoInicial && MASSA_CAMPOS().some(c => c.k === campoInicial) ? campoInicial : 'classe';
  $('#dm-valor').value = ''; $('#dm-atual').value = ''; $('#dm-vazios').checked = false;
  $('#dm-escopo').value = T.sel.size ? 'sel' : ($('#t-filtro').value || $('#t-filtro-tipo').value ? 'filtro' : 'todas');
  configurarCampoMassa();
  d.hidden = false; $('#dm-valor').focus();
  const fim = () => { d.hidden = true; d.onkeydown = null; };
  $('#dm-cancelar').onclick = fim;
  d.onkeydown = e => { if (e.key === 'Escape') fim(); if (e.key === 'Enter' && e.target.tagName !== 'SELECT') $('#dm-ok').click(); };
  $('#dm-ok').onclick = () => {
    const c = COLS.find(x => x.k === sel.value);
    const nv = massaNormalizar(c, $('#dm-valor').value);
    if (nv.erro) { toast(nv.erro, 'erro'); return; }
    const alvo = massaLinhas($('#dm-escopo').value);
    const atual = $('#dm-atual').value, soVazios = $('#dm-vazios').checked;
    let n = 0;
    for (const r of alvo) {
      if (atual.trim() && !massaIgual(c, r, atual)) continue;
      if (soVazios && String(r[c.k] ?? '').trim()) continue;
      if (r[c.k] === nv.v) continue;
      r[c.k] = nv.v; aplicarRegras(r, c.k); n++;
    }
    fim();
    if (!n) { toast('Nenhuma linha foi alterada.', 'aviso'); return; }
    toast(`${n} linha(s) alterada(s) em "${c.h}".`, 'ok');
    if (c.k === 'bem') atualizarPrincipais();
    if ((c.k === 'nPrinc' || c.k === 'bem') && agruparPorPrincipal()) return;
    refreshInputs(); atualizarTotais(); salvarTratamento();
  };
}

/* ---------- subtotal do filtro (linha extra; o TOTAL não muda) ---------- */
function atualizarSubtotal() {
  if (!T) return;
  const q = norm($('#t-filtro').value), tipo = $('#t-filtro-tipo').value;
  const termos = q ? q.split(' ') : [];
  const tr = $('#tr-sub'), tab = tr.closest('table');
  if (!termos.length && !tipo) { tr.hidden = true; tab.classList.remove('com-sub'); return; }
  const principais = new Set(T.rows.filter(r => String(r.bem).toUpperCase() === 'X').map(r => String(r.ord)));
  let n = 0, qtd = 0, cen = 0;
  for (const r of T.rows) if (linhaCombina(r, termos, tipo, principais)) { n++; qtd += Number(r.qtd) || 0; cen += cents(r.valor); }
  $('#tf-sub-qtd').textContent = qtd; $('#tf-sub-valor').textContent = fmt(cen / 100);
  $('#tf-sub-info').textContent = `${n} de ${T.rows.length} linha(s) no filtro`;
  tr.hidden = false; tab.classList.add('com-sub');
}

/* ---------- filtro do tratamento ---------- */
function linhaCombina(r, termos, tipo, principais) {
  const bem = String(r.bem).toUpperCase();
  if (tipo === 'X' && bem !== 'X') return false;
  if (tipo === 'VAL' && bem !== 'VAL') return false;
  if (tipo === 'INC' && !(bem !== 'X' && bem !== 'VAL' && ehFilho(r, principais))) return false;
  if (tipo === 'neg' && !(cents(r.valor) < 0)) return false;
  if (tipo === 'pend' && !OBRIG.some(([k]) => !String(r[k] ?? '').trim())) return false;
  if (tipo === 'solto' && (bem === 'X' || ehFilho(r, principais))) return false;
  if (!termos.length) return true;
  const txt = norm(COLS.map(c => c.t === 'money' ? fmt(r[c.k]) + ' ' + r[c.k] : r[c.k]).join(' '));
  return termos.every(t => txt.includes(t));
}
function aplicarFiltroTrat() {
  if (!T) return;
  const q = norm($('#t-filtro').value), tipo = $('#t-filtro-tipo').value;
  const termos = q ? q.split(' ') : [];
  const principais = new Set(T.rows.filter(r => String(r.bem).toUpperCase() === 'X').map(r => String(r.ord)));
  const trs = $$('#tb-trat tr');
  let n = 0;
  T.rows.forEach((r, i) => {
    const ok = linhaCombina(r, termos, tipo, principais);
    if (trs[i]) trs[i].hidden = !ok;
    if (ok) n++;
  });
  const ativo = !!(termos.length || tipo);
  $('#t-filtro-limpar').hidden = !ativo;
  $('#t-filtro-info').textContent = ativo ? `${n} de ${T.rows.length} linhas` : '';
  atualizarSubtotal();
}

function atualizarPrincipais() {
  $('#dl-princ').innerHTML = T.rows.filter(r => r.bem === 'X').map(r => `<option value="${esc(r.ord)}"></option>`).join('');
}

function atualizarTotais() {
  let q = 0, c = 0;
  for (const r of T.rows) { q += Number(r.qtd) || 0; c += cents(r.valor); }
  $('#t-soma').textContent = fmt(c / 100);
  $('#t-qtd').textContent = q;
  $('#tf-qtd').textContent = q;
  $('#tf-valor').textContent = fmt(c / 100);
  atualizarSubtotal();
  const dif = Math.round(cents(T.oficial) - c) / 100;
  const el = $('#t-dif');
  el.textContent = fmt(dif);
  const ok = Math.abs(dif) < 0.005;
  el.dataset.estado = ok ? 'ok' : 'dif';
  $('#t-dif-rotulo').textContent = ok ? 'Conciliado' : 'Diferença para o saldo oficial';
  $('#t-sel').textContent = T.sel.size ? `${T.sel.size} linha(s) selecionada(s)` : 'Nenhuma linha selecionada';
}

/* ---------- regras da planilha (porta do Worksheet_Change) ---------- */
function aplicarRegras(r, k) {
  if (k === 'bem') {
    if (r.bem === 'X') r.nPrinc = '';              // principal não tem Nº principal
  }
  if (k === 'patrim' && r.bem === 'X') {
    for (const o of T.rows) if (o.nPrinc === r.ord && o.bem !== 'X') o.patrim = r.patrim;
  }
  if (k === 'nPrinc' && r.nPrinc !== '') {
    const p = T.rows.find(o => o.ord === r.nPrinc && o.bem === 'X');
    if (p) {                                        // espelha Nº patrimônio, centros de custo e localização
      r.patrim = p.patrim;
      if (p.ccDep) r.ccDep = p.ccDep;
      if (p.ccResp) r.ccResp = p.ccResp;
      if (p.local) r.local = p.local;
    }
  }
}

function aoEditarCelula(el) {
  if (!T) return;
  const tr = el.closest('tr');
  const r = T.rows.find(x => x._id === tr.dataset.id);
  const k = el.dataset.k;
  const c = COLS.find(x => x.k === k);
  if (!r || !c) return;
  let v = el.value;
  if (c.t === 'money') {
    const n = parseNumBR(v);
    if (Number.isNaN(n)) { toast('Valor inválido. Use o formato 1.234,56', 'erro'); el.value = fmt(r.valor); return; }
    v = Math.round(n * 100) / 100;
  } else if (c.t === 'int') {
    const n = parseInt(v, 10);
    v = Number.isFinite(n) && n >= 0 ? n : 0;
  } else {
    v = String(v).trim();
    if (k === 'bem') v = v.toUpperCase();
  }
  r[k] = v;
  if (c.t === 'money') el.value = fmt(v);
  else if (c.t === 'int') el.value = String(v);
  aplicarRegras(r, k);
  if (k === 'bem') atualizarPrincipais();
  if ((k === 'nPrinc' || k === 'bem') && agruparPorPrincipal()) { toast('Linha movida para baixo do principal; ORD renumerado.', 'ok'); return; }
  refreshInputs();
  atualizarTotais();
  salvarTratamento();
}

/* ---------- operações dos botões ---------- */
function aplicarOrdem(novas, mapa, excl) {
  // Atualiza a coluna E (Nº principal) só quando ela aponta para um ORD desta tabela.
  // Valores de fora (ex.: imobilizado definitivo) ficam como estão.
  for (const r of novas) {
    const e = String(r.nPrinc ?? '').trim();
    if (!e) continue;
    if (mapa.has(e)) r.nPrinc = mapa.get(e);
    else if (excl.has(e)) r.nPrinc = '';
  }
  novas.forEach((r, i) => { r.ord = String(i + 1); });
  T.rows = novas;
  T.sel = new Set(Array.from(T.sel).filter(id => novas.some(r => r._id === id)));
  T.ancora = null;
  $('#tb-trat').innerHTML = T.rows.map(rowHTML).join('');
  atualizarPrincipais();
  refreshInputs();
  atualizarTotais();
  aplicarFiltroTrat();
  salvarTratamento();
}

// Rateio exato de centavos: o resto vai de 1 em 1 centavo para as primeiras linhas
function ratear(valor, qtd) {
  if (qtd <= 1) return [Math.round(valor * 100) / 100];
  const total = cents(valor), sinal = total < 0 ? -1 : 1, abs = Math.abs(total);
  const q = Math.floor(abs / qtd), resto = abs % qtd;
  return Array.from({ length: qtd }, (_, i) => sinal * (q + (i < resto ? 1 : 0)) / 100);
}

function desmembrar() {
  const novas = [], mapa = new Map();
  let houve = 0;
  for (const r of T.rows) {
    const q = Math.trunc(Number(r.qtd) || 0);
    if (q > 1) {
      houve++;
      const rat = ratear(r.valor, q);
      for (let i = 0; i < q; i++) {
        const c = i === 0 ? r : Object.assign({}, r, { _id: novoId() });
        c.qtd = 1; c.valor = rat[i];
        novas.push(c);
        if (i === 0) mapa.set(r.ord, String(novas.length));
      }
    } else {
      novas.push(r);
      mapa.set(r.ord, String(novas.length));
    }
  }
  if (!houve) { toast('Nenhuma linha com quantidade maior que 1 para desmembrar.', 'aviso'); return; }
  aplicarOrdem(novas, mapa, new Set());
  toast('Desmembramento concluído, com rateio exato de centavos.', 'ok');
}

function preencherVazios() {
  const g = T.geral;
  let n = 0;
  for (const r of T.rows) {
    const set = (k, v) => { if (!String(r[k] ?? '').trim() && v) { r[k] = v; n++; } };
    set('ativo', g.ativo); set('classe', g.classe); set('ccDep', g.ccDep); set('ccResp', g.ccResp); set('local', g.local);
  }
  refreshInputs(); salvarTratamento();
  toast(n ? `${n} campo(s) em branco preenchido(s) com os padrões gerais.` : 'Nenhum campo em branco para preencher.', n ? 'ok' : 'aviso');
}

function adicionarLinha() {
  if (!T) return;
  const g = T.geral;
  const novo = {
    _id: novoId(), ord: String(T.rows.length + 1), ativo: g.ativo || T.imob, bem: '', classe: g.classe || '', nPrinc: '',
    qtd: 1, valor: 0, pedido: '', item: '', denom: 'NOVO ITEM', nf: '', serie: '', patrim: '',
    ccDep: g.ccDep || '', ccResp: g.ccResp || '', centro: 'MB01', local: g.local || '', placa: '', tipo: 'MATERIAL', data: '',
  };
  aplicarOrdem(T.rows.concat([novo]), new Map(), new Set());
  const tr = $('#tb-trat tr:last-child'); if (tr) tr.scrollIntoView({ block: 'nearest' });
  toast('Linha adicionada ao final da tabela.', 'ok');
}
function duplicarSelecionadas() {
  if (!T) return;
  const n = T.sel.size;
  if (!n) { toast('Selecione uma ou mais linhas clicando no número do ORD.', 'aviso'); return; }
  const novas = [], mapa = new Map();
  for (const r of T.rows) {
    novas.push(r); mapa.set(r.ord, String(novas.length));
    if (T.sel.has(r._id)) {
      const c = Object.assign({}, r, { _id: novoId() });
      if (c.bem === 'X') c.bem = '';          // a cópia não vira outro principal
      novas.push(c);
    }
  }
  aplicarOrdem(novas, mapa, new Set());
  toast(`${n} linha(s) duplicada(s).`, 'ok');
}

async function excluirSelecionadas() {
  const n = T.sel.size;
  if (!n) { toast('Selecione uma ou mais linhas clicando no número do ORD.', 'aviso'); return; }
  if (!await confirmar('Excluir linhas', `Excluir ${n} linha(s) selecionada(s)? O ORD será renumerado.`, 'Excluir')) return;
  const novas = [], mapa = new Map(), excl = new Set();
  for (const r of T.rows) {
    if (T.sel.has(r._id)) excl.add(r.ord);
    else { novas.push(r); mapa.set(r.ord, String(novas.length)); }
  }
  aplicarOrdem(novas, mapa, excl);
  toast(`${n} linha(s) excluída(s).`, 'ok');
}

async function aplicarVAL() {
  const porOrd = new Map(T.rows.map(r => [r.ord, r]));
  const somaAlvo = new Map(), excluir = new Set(), avisos = [];
  let aplicadas = 0, totalDelta = 0;
  for (const r of T.rows) {
    if (String(r.bem).toUpperCase() !== 'VAL') continue;
    const ref = String(r.nPrinc ?? '').trim();
    if (!ref) { avisos.push(`ORD ${r.ord}: sem Nº Principal`); continue; }
    const alvo = porOrd.get(ref);
    if (!alvo) { avisos.push(`ORD ${r.ord}: o Nº ${ref} não existe na tabela`); continue; }
    if (String(alvo.bem).toUpperCase() === 'VAL') { avisos.push(`ORD ${r.ord}: aponta para outra linha VAL`); continue; }
    let delta = cents(r.valor);
    if (estado.cfg.vaModulo) delta = Math.abs(delta);
    somaAlvo.set(alvo._id, (somaAlvo.get(alvo._id) || 0) + delta);
    excluir.add(r._id);
    aplicadas++; totalDelta += delta;
  }
  if (!aplicadas) { toast('Nenhuma linha VAL pôde ser aplicada.' + (avisos.length ? ' ' + avisos.join('; ') : ''), 'aviso'); return; }
  const msg = `Aplicar ${aplicadas} linha(s) VAL (soma de ${fmt(totalDelta / 100)}) e excluí-las?` +
    (avisos.length ? ` Não serão aplicadas: ${avisos.join('; ')}.` : '');
  if (!await confirmar('Aplicar VAL', msg, 'Aplicar')) return;
  for (const r of T.rows) if (somaAlvo.has(r._id)) r.valor = (cents(r.valor) + somaAlvo.get(r._id)) / 100;
  const novas = [], mapa = new Map(), excl = new Set();
  for (const r of T.rows) {
    if (excluir.has(r._id)) excl.add(r.ord);
    else { novas.push(r); mapa.set(r.ord, String(novas.length)); }
  }
  aplicarOrdem(novas, mapa, excl);
  toast(`${aplicadas} linha(s) VAL aplicada(s) e excluída(s).`, 'ok');
}

// Equivalente ao Val() do VBA: lê o número do início do texto e ignora o resto
function vbVal(s) {
  const m = String(s).trim().match(/^[+-]?(\d+\.?\d*|\.\d+)/);
  return m ? parseFloat(m[0]) : 0;
}
// "NF 000093872-2 ULTRACORTE Pd. 4500668256"  ->  "NF-093872 ULTRACORTE PED.4500668256"
function normalizarNF(orig) {
  let s = String(orig ?? '').trim();
  if (s.toUpperCase().startsWith('NF ID')) s = 'NF ' + s.slice(5).trim();
  if (s.slice(0, 2).toUpperCase() !== 'NF') return orig;
  s = s.toUpperCase().replace('NF ', 'NF-');
  const pos = s.indexOf(' ');
  if (pos < 0) return orig;
  const parte1 = s.slice(0, pos);
  const parte2 = s.slice(pos + 1).trim().replace(/PD\. /g, 'PED.');
  const resto = parte1.slice(3);
  const n = vbVal(resto);
  if (n !== 0) return 'NF-' + String(Math.round(n)).padStart(6, '0') + ' ' + parte2;
  if (resto === '' || !/[^0-]/.test(resto)) return 'NF-' + parte2;
  return 'NF-' + resto + ' ' + parte2;
}
function ajustarNF() {
  let n = 0;
  for (const r of T.rows) {
    const novo = normalizarNF(r.nf);
    if (novo !== r.nf) { r.nf = novo; n++; }
  }
  refreshInputs(); salvarTratamento();
  toast(n ? `${n} descrição(ões) de NF ajustada(s).` : 'Nenhuma descrição de NF precisou de ajuste.', n ? 'ok' : 'aviso');
}

/* ---------- exportar / importar ---------- */
async function baixarArquivo(nome, dados) {
  let d = null;
  try { d = (window.claude && window.claude.use) ? await window.claude.use('downloads') : null; } catch (e) { d = null; }
  if (d) {
    try { await d.save({ filename: nome, data: dados }); toast('Arquivo pronto: ' + nome, 'ok'); return true; }
    catch (e) { toast(e && e.code === 'declined' ? 'Download cancelado.' : 'Não foi possível salvar o arquivo: ' + ((e && e.message) || e), e && e.code === 'declined' ? 'aviso' : 'erro'); return false; }
  }
  const blob = new Blob([dados], { type: /\.json$/i.test(nome) ? 'application/json' : /\.zip$/i.test(nome) ? 'application/zip' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Arquivo gerado: ' + nome, 'ok');
  return true;
}

async function exportarPre() {
  if (!T.rows.length) { toast('Não há itens para exportar.', 'aviso'); return; }
  const aoa = [COLS.map(c => c.h)];
  for (const r of T.rows) aoa.push(COLS.map(c => {
    if (c.t === 'money') return Number(r[c.k]) || 0;
    if (c.t === 'int') return Number(r[c.k]) || 0;
    return r[c.k] == null ? '' : String(r[c.k]);     // texto: preserva números de 12 dígitos
  }));
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = COLS.map(c => ({ wch: c.wide ? 42 : (c.k === 'ativo' || c.k === 'nPrinc' ? 18 : 14) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pré-Preenchimento');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  await baixarArquivo(`pre-preenchimento_${T.imob}.xlsx`, buf);
}

async function importarPre(file) {
  try {
    const { ws } = await lerAba(file, []);
    const L = criarLeitor(ws);
    const hdr = {};
    for (let c = L.c0; c <= L.c1; c++) { const k = norm(L.get(L.r0, c)); if (k) hdr[k] = c; }
    const porNome = COLS.every(c => norm(c.h) in hdr);
    const pos = c => porNome ? hdr[norm(c.h)] : L.c0 + COLS.indexOf(c);
    const novas = [];
    for (let r = L.r0 + 1; r <= L.r1; r++) {
      const ordTxt = chave(L.get(r, pos(COLS[0])));
      if (ordTxt.toUpperCase() === 'TOTAL') continue;
      const row = { _id: novoId() };
      let algum = false;
      for (const c of COLS) {
        const raw = L.get(r, pos(c));
        if (c.t === 'money') row[c.k] = Math.round((num(raw)) * 100) / 100;
        else if (c.t === 'int') row[c.k] = Math.max(0, Math.trunc(num(raw)));
        else row[c.k] = chave(raw);
        if (raw != null && chave(raw) !== '' && c.k !== 'ord') algum = true;
      }
      if (algum) novas.push(row);
    }
    if (!novas.length) { toast('Nenhuma linha de item encontrada no arquivo.', 'aviso'); return; }
    if (!await confirmar('Importar pré-preenchimento', `Substituir a tabela atual pelas ${novas.length} linha(s) de "${file.name}"?`, 'Importar')) return;
    const mapa = new Map(); const excl = new Set();
    novas.forEach((r, i) => { if (r.ord) mapa.set(String(r.ord), String(i + 1)); });
    T.rows = novas; T.sel = new Set();
    aplicarOrdem(novas, mapa, excl);
    toast(`${novas.length} linha(s) importada(s).`, 'ok');
  } catch (e) {
    console.error(e);
    toast('Não foi possível ler o arquivo: ' + (e.message || e), 'erro');
  }
}


/* ------------------------------ formulários de movimentação ------------------------------ */
const FORM_TITULO = 'FORMULÁRIO DE MOVIMENTAÇÃO DE ATIVO IMOBILIZADO';
// Layout idêntico ao formulário oficial (A:T). k = campo do tratamento; num = grava como número; fmt = formato da célula
const FORM_COLS = [
  { h: 'EMPRESA', k: 'empresa', w: 9.5, fmt: '@' },
  { h: 'ATIVO EM ANDAMENTO', k: 'ativo', w: 26.5, num: true, fmt: '0' },
  { h: 'BEM PRINCIPAL', k: 'bem', w: 19.7 },
  { h: 'CLASSE DO IMOBILIZADO', k: 'classe', w: 28.6 },
  { h: 'Nº PRINCIPAL DO IMOBILIZADO', k: 'nPrinc', w: 29.3, num: true, fmt: '0' },
  { h: 'DENOMINAÇÃO DO IMOBILIZADO', k: 'denom', w: 50.7 },
  { h: 'DENOMINAÇÃO DO IMOBILIZADO (NF. FORNECEDOR.PEDIDO)', k: 'nf', w: 56.7, fmt: '@' },
  { h: 'NÚM.PEDIDO', k: 'pedido', w: 15.4, fmt: '0' },
  { h: 'Nº DE SÉRIE', k: 'serie', w: 14.6 },
  { h: 'Nº PATRIM.', k: 'patrim', w: 16, num: true },
  { h: 'C.C. DEPREC.', k: 'ccDep', w: 16.7, num: true, fmt: '0' },
  { h: 'C.C. RESP.', k: 'ccResp', w: 17.6, num: true },
  { h: 'CENTRO', k: 'centro', w: 15.3, fmt: '@' },
  { h: 'LOCALIZAÇÃO DO IMOBILIZADO', k: 'local', w: 29.3 },
  { h: 'PLACA DO VEÍCULO', k: 'placa', w: 29.7, fmt: '@' },
  { h: 'ORDEM INTERNA', k: 'ordemInterna', w: 17.7, num: true, fmt: '0' },
  { h: 'ELEMENTO PEP', k: 'pep', w: 25 },
  { h: 'VALOR', k: 'valor', w: 18.4, money: true },
  { h: 'ITEM', k: 'item', w: 10.7, num: true, aux: true },
  { h: 'TIPO', k: 'tipo', w: 10.4, aux: true },
];
const FMT_MOEDA = '_(* #,##0.00_);_(* \\(#,##0.00\\);_(* "-"??_);_(@_)';

function dadosDoImob(imob) {
  if (T && T.imob === imob) return { rows: T.rows.map(({ _id, ...r }) => r), geral: T.geral };
  return store.get('pep.trat.v1.' + imob);
}
const OBRIG = [['ativo', 'ativo'], ['classe', 'classe'], ['ccDep', 'C.C. deprec.'], ['ccResp', 'C.C. resp.'], ['local', 'localização'], ['denom', 'denominação']];
function resumoForm(imob) {
  const d = dadosDoImob(imob); if (!d) return null;
  const soma = Math.round(d.rows.reduce((t, r) => t + (Number(r.valor) || 0), 0) * 100) / 100;
  let oficial = 0;
  try { oficial = montarItens(imob).oficial; } catch (e) { /* sem base */ }
  const pend = d.rows.filter(r => OBRIG.some(([k]) => !String(r[k] ?? '').trim())).length;
  const p = estado.base && estado.base.panel.find(x => x.imob === imob);
  return { imob, objeto: p ? p.objeto : '', rows: d.rows, itens: d.rows.length, soma, oficial, dif: Math.round((soma - oficial) * 100) / 100, pend };
}
// O formulário não tem coluna de quantidade: cada linha com QTD > 1 sai desmembrada em unidades (rateio exato de centavos)
function expandirUnidades(rows) {
  const out = [];
  for (const r of rows) {
    const q = Math.trunc(Number(r.qtd) || 0);
    if (q > 1) { ratear(Number(r.valor) || 0, q).forEach(v => out.push(Object.assign({}, r, { qtd: 1, valor: v }))); }
    else out.push(r);
  }
  return out;
}
// Cada principal (X) seguido dos seus incorporados e ajustes
function agruparParaForm(rows) {
  const principais = new Set(rows.filter(r => String(r.bem).toUpperCase() === 'X').map(r => String(r.ord)));
  const filhos = new Map();
  for (const r of rows) if (ehFilho(r, principais)) { const k = String(r.nPrinc).trim(); (filhos.get(k) || filhos.set(k, []).get(k)).push(r); }
  const out = [], usados = new Set();
  for (const r of rows) {
    if (ehFilho(r, principais)) continue;
    out.push(r);
    const k = String(r.ord);
    if (String(r.bem).toUpperCase() === 'X' && !usados.has(k)) { usados.add(k); (filhos.get(k) || []).forEach(f => out.push(f)); }
  }
  return out;
}
const maxLinhas = () => Math.min(400, Math.max(1, parseInt($('#f-max').value, 10) || 400));

function lotesForm(resumos) {
  const max = maxLinhas(), lotes = []; let cur = [];
  for (const r of resumos) {
    const rows = agruparParaForm(expandirUnidades(r.rows)).map(x => Object.assign({}, x, { _imob: r.imob, _objeto: r.objeto }));
    if (rows.length <= max && cur.length + rows.length > max) { lotes.push(cur); cur = []; }
    for (const x of rows) { if (cur.length >= max) { lotes.push(cur); cur = []; } cur.push(x); }
  }
  if (cur.length) lotes.push(cur);
  return lotes;
}

function renderFormularios() {
  const imobs = [...estado.salvos].sort();
  if (!estado.formSel) estado.formSel = new Set(imobs);
  for (const i of [...estado.formSel]) if (!estado.salvos.has(i)) estado.formSel.delete(i);
  const res = imobs.map(resumoForm).filter(Boolean);
  $('#form-vazio').hidden = res.length > 0;
  $('#form-wrap').hidden = !res.length; $('#form-rodape').hidden = !res.length;
  $('#tb-form').innerHTML = res.map(r => `<tr data-imob="${esc(r.imob)}">
    <td class="c-c"><input type="checkbox" data-sel="${esc(r.imob)}" aria-label="Selecionar ${esc(r.imob)}" ${estado.formSel.has(r.imob) ? 'checked' : ''}></td>
    <td><span class="mono">${esc(r.objeto)}</span></td>
    <td class="mono">${esc(r.imob)}</td>
    <td class="c-r">${r.itens}</td>
    <td class="c-r mono">${fmt(r.soma)}</td>
    <td class="c-r mono">${fmt(r.oficial)}</td>
    <td class="c-r mono"><span class="pill ${Math.abs(r.dif) < 0.005 ? 'pill-ok' : 'pill-warn'}">${Math.abs(r.dif) < 0.005 ? 'Confere' : fmt(r.dif)}</span></td>
    <td>${r.pend ? `<span class="pill pill-neg">${r.pend} item(ns)</span>` : '<span class="pill pill-ok">Nenhuma</span>'}</td>
    <td>${seloChamado(r.imob)}</td>
    <td class="acoes"><button type="button" class="btn btn-claro btn-mini" data-abrir="${esc(r.imob)}">Abrir</button> <button type="button" class="btn btn-claro btn-mini btn-perigo" data-excluir="${esc(r.imob)}" aria-label="Excluir formulário ${esc(r.imob)}">🗑️ Excluir</button></td>
  </tr>`).join('');
  const sel = res.filter(r => estado.formSel.has(r.imob));
  $('#form-n').textContent = res.length;
  $('#form-sel').textContent = sel.length;
  const lotes = lotesForm(sel);
  $('#form-linhas').textContent = lotes.reduce((t, l) => t + l.length, 0).toLocaleString('pt-BR');
  $('#form-lotes').textContent = lotes.length;
  $('#btn-form-gerar').disabled = !sel.length;
  $('#btn-form-excluir').disabled = !sel.length;
  $('#btn-form-chamado').disabled = !sel.length;
}

function valorCelula(c, r, empresa) {
  if (c.k === 'empresa') return String(empresa);
  if (c.k === 'ordemInterna') return tipoObjeto(r._objeto) === 'PEP' ? '' : String(r._objeto || '');
  if (c.k === 'pep') return tipoObjeto(r._objeto) === 'PEP' ? String(r._objeto || '') : '';
  if (c.money) return Math.round((Number(r.valor) || 0) * 100) / 100;
  const v = r[c.k] == null ? '' : String(r[c.k]).trim();
  if (c.num && /^\d{1,15}$/.test(v)) return Number(v);
  return v;
}

async function montarPlanilha(linhas, empresa, nomeAba) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Gestão de PEP';
  const ws = wb.addWorksheet(nomeAba.slice(0, 31), { views: [{ state: 'frozen', ySplit: 2 }] });
  const n = FORM_COLS.length, ult = linhas.length + 2, tot = ult + 1;
  const VERM = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC00000' } };
  const CINZA = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
  const med = { style: 'medium', color: { argb: 'FF000000' } }, fino = { style: 'thin', color: { argb: 'FF000000' } };
  FORM_COLS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });
  // linha 1: título
  ws.mergeCells(1, 1, 1, n);
  const t = ws.getCell(1, 1);
  t.value = FORM_TITULO; t.fill = VERM;
  t.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  t.alignment = { horizontal: 'center', vertical: 'center' };
  ws.getRow(1).height = 19.5;
  for (let i = 1; i <= n; i++) ws.getCell(1, i).border = { top: med, bottom: med, left: i === 1 ? med : undefined, right: i === n ? med : undefined };
  // linha 2: cabeçalho
  FORM_COLS.forEach((c, i) => {
    const cell = ws.getCell(2, i + 1);
    cell.value = c.h; cell.fill = c.aux ? CINZA : VERM;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: c.aux ? 'FF000000' : 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'center', wrapText: true };
    cell.border = { top: med, bottom: fino, left: i === 0 ? med : fino, right: i === n - 1 ? med : fino };
  });
  // dados
  linhas.forEach((r, k) => {
    const row = ws.getRow(k + 3);
    FORM_COLS.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      const v = valorCelula(c, r, empresa);
      cell.value = v;
      cell.numFmt = c.money ? FMT_MOEDA : (typeof v === 'number' ? (c.fmt && c.fmt !== '@' ? c.fmt : '0') : (c.fmt === '@' ? '@' : 'General'));
      cell.font = { name: 'Calibri', size: 11 };
      cell.alignment = { horizontal: 'center', vertical: 'center' };
      if (i === 0) cell.border = { left: med };
      if (i === n - 1) cell.border = Object.assign({}, cell.border, { right: med });
    });
  });
  // linha de total (R = soma do valor)
  const colValor = FORM_COLS.findIndex(c => c.money) + 1;
  const letra = ws.getColumn(colValor).letter;
  for (let i = 1; i <= n; i++) {
    const cell = ws.getCell(tot, i);
    cell.fill = VERM; cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center' };
    cell.border = { bottom: med, left: i === 1 ? med : undefined, right: i === n ? med : undefined };
  }
  const soma = linhas.reduce((x, r) => x + (Number(r.valor) || 0), 0);
  const ct = ws.getCell(tot, colValor);
  ct.value = { formula: `SUM(${letra}3:${letra}${ult})`, result: Math.round(soma * 100) / 100 };
  ct.numFmt = FMT_MOEDA;
  ws.getRow(tot).height = 15.75;
  return await wb.xlsx.writeBuffer();
}


async function excluirFormularios(imobs) {
  imobs = imobs.filter(i => estado.salvos.has(i));
  if (!imobs.length) { toast('Nenhum formulário selecionado.', 'aviso'); return; }
  const txt = imobs.length === 1
    ? `Excluir o tratamento salvo do imobilizado ${imobs[0]}? Os itens tratados serão perdidos e o imobilizado volta a "Pronto para Tratamento" no Painel.`
    : `Excluir ${imobs.length} tratamentos salvos? Os itens tratados serão perdidos e os imobilizados voltam a "Pronto para Tratamento" no Painel.`;
  if (!await confirmar('Excluir formulário', txt, 'Excluir')) return;
  for (const i of imobs) {
    store.del('pep.trat.v1.' + i);
    marcarTrat(i, 'Descartado', { acao: 'Descartou o tratamento' });
    estado.salvos.delete(i);
    if (estado.formSel) estado.formSel.delete(i);
    if (T && T.imob === i) { clearTimeout(saveTimer); saveTimer = null; T = null; }
  }
  renderFormularios(); mostrarView(); atualizarCasca();
  toast(`${imobs.length} formulário(s) excluído(s).`, 'ok');
}

async function gerarFormularios(imobs) {
  salvarAgora();
  if (!window.ExcelJS) { toast('A biblioteca de planilhas não carregou. Verifique a conexão e recarregue a página.', 'erro'); return; }
  const res = imobs.map(resumoForm).filter(Boolean);
  if (!res.length) { toast('Nada para gerar: nenhum tratamento salvo.', 'aviso'); return; }
  const pend = res.filter(r => r.pend), dif = res.filter(r => Math.abs(r.dif) >= 0.005);
  const semPrinc = res.filter(r => !r.rows.some(x => String(x.bem).toUpperCase() === 'X'));
  if (pend.length || dif.length || semPrinc.length) {
    const partes = [];
    if (semPrinc.length) partes.push(`${semPrinc.length} sem nenhum item como Principal (X)`);
    if (pend.length) partes.push(`${pend.length} imobilizado(s) com itens incompletos`);
    if (dif.length) partes.push(`${dif.length} com diferença contra o saldo oficial`);
    if (!await confirmar('Gerar mesmo assim?', partes.join(' e ') + '. Deseja gerar o formulário assim mesmo?', 'Gerar')) return;
  }
  const empresa = ($('#f-empresa').value || '2800').trim();
  const lotes = lotesForm(res);
  const hoje = new Date().toISOString().slice(0, 10);
  toast('Gerando formulário…', 'info');
  try {
    const arquivos = [], usados = new Set();
    const d = new Date(), p2 = x => String(x).padStart(2, '0');
    const dia = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`, hora = `${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    for (let i = 0; i < lotes.length; i++) {
      const lote = lotes[i];
      const imobsLote = [...new Set(lote.map(r => r._imob))];
      const aba = `${imobsLote[0]}_${i + 1}_${dia}_${hora}`;
      const buf = await montarPlanilha(lote, empresa, aba);
      const peds = [...new Set(lote.map(r => String(r.pedido || '').trim()).filter(Boolean))];
      let base = peds.length === 1 ? peds[0] : `FORMULARIO_${imobsLote[0]}`;
      let nome = base + '.xlsx', q = 2;
      while (usados.has(nome)) nome = `${base}_${q++}.xlsx`;
      usados.add(nome);
      arquivos.push({ nome, buf });
      await tick();
    }
    if (arquivos.length === 1) { const ok1 = await baixarArquivo(arquivos[0].nome, arquivos[0].buf); if (ok1) await ofertarChamado(res, arquivos.map(a => a.nome)); return; }
    if (!window.JSZip) { toast('A biblioteca de ZIP não carregou. Recarregue a página.', 'erro'); return; }
    const zip = new JSZip();
    arquivos.forEach(a => zip.file(a.nome, a.buf));
    const dadosZip = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    const okZ = await baixarArquivo(`FORMULARIOS_MOVIMENTACAO_${hoje}.zip`, dadosZip);
    if (okZ) await ofertarChamado(res, arquivos.map(a => a.nome));
  } catch (e) { console.error(e); toast('Erro ao gerar o formulário: ' + (e.message || e), 'erro'); }
}



/* ------------------------------ equipe: pasta compartilhada ------------------------------ */
// Cada pessoa grava SÓ o seu arquivo (pep_<nome>.json) na pasta da rede e lê o de todas as outras.
// Assim não há dois escrevendo no mesmo arquivo, e funciona sem servidor nem instalação (Edge/Chrome).
const usuarioAtual = () => String(store.get('pep.usuario') || '').trim();
const slugNome = n => norm(n).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'usuario';
const SH = { dir: null, estado: 'desconectado', remotos: {}, cache: {}, ultima: null, erro: '', ocupado: false, sujo: false, timer: null, agenda: null, pessoas: [] };
let atividades = (() => { const v = store.get('pep.atividades.v1'); return Array.isArray(v) ? v : []; })();
let lixeira = (() => { const v = store.get('pep.chamados.lixeira'); return Array.isArray(v) ? v : []; })();
let atvLimpoAte = String(store.get('pep.atividades.limpoAte') || '');
let tratMeta = store.get('pep.trat.meta.v1') || {};      // minhas marcações: imob -> {usuario, em, estado, ...}

const idb = {
  abrir() { return new Promise((ok, no) => { const r = indexedDB.open('pep-compartilhado', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async get(k) { const db = await this.abrir(); return new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); },
  async set(k, v) { const db = await this.abrir(); return new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); },
  async del(k) { const db = await this.abrir(); return new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); },
};

function registrar(acao, imob, extra = {}) {
  atividades.push(Object.assign({ id: novoIdChamado(), em: agoraISO(), usuario: usuarioAtual() || '(sem nome)', acao, imob, objeto: objetoDoImob(imob) }, extra));
  if (atividades.length > 600) atividades = atividades.slice(-600);
  store.set('pep.atividades.v1', atividades);
  shAgendar();
}
function marcarTrat(imob, est, extra = {}) {
  const { acao, ...resto } = extra;
  tratMeta[imob] = Object.assign({ usuario: usuarioAtual(), em: agoraISO(), estado: est, objeto: objetoDoImob(imob) }, resto);
  store.set('pep.trat.meta.v1', tratMeta);
  if (acao) registrar(acao, imob, { valor: resto.soma });
  else shAgendar();
}
// situação mais recente do imobilizado entre todas as pessoas (inclui a minha)
function situacaoDe(imob) {
  let best = tratMeta[imob] || null;
  for (const d of Object.values(SH.remotos)) { const t = d && d.trat && d.trat[imob]; if (t && (!best || String(t.em) > String(best.em))) best = t; }
  return best && best.estado !== 'Descartado' ? best : null;
}
function chaveSituacao(p) {
  const ch = chamadoDoImob(p.imob), sit = situacaoDe(p.imob);
  if (ch && ch.status === 'Concluído') return 'concluido';
  if (ch && chAtivo(ch)) return 'chamado';
  if (sit && sit.estado === 'Formulário gerado') return 'formulario';
  if (sit || estado.salvos.has(p.imob)) return 'tratando';
  return 'pendente';
}
function pessoaDe(p) {
  const sit = situacaoDe(p.imob), ch = chamadoDoImob(p.imob);
  return (sit && sit.usuario) || (ch && (ch.autor || ch.criadoPor)) || (estado.salvos.has(p.imob) ? usuarioAtual() : '');
}
function combinaSituacao(p, sit, pessoa) {
  if (sit && chaveSituacao(p) !== sit) return false;
  if (pessoa && pessoaDe(p) !== pessoa) return false;
  return true;
}
function pillSituacao(imob, emTrat) {
  const sit = situacaoDe(imob);
  const quem = sit && sit.usuario ? ` · ${esc(sit.usuario)}` : '';
  const tip = sit ? `title="${esc(sit.estado)} em ${esc(new Date(sit.em).toLocaleString('pt-BR'))}"` : '';
  if (sit && sit.estado === 'Formulário gerado') return `<span class="pill pill-info" ${tip}>Formulário gerado${quem}</span>`;
  if (sit) return `<span class="pill pill-warn" ${tip}>Em tratamento${quem}</span>`;
  if (emTrat) return '<span class="pill pill-warn">Em tratamento</span>';
  return '<span class="pill pill-ok">Pronto para Tratamento</span>';
}

/* --- leitura / gravação na pasta --- */
async function shLer() {
  const novos = {};
  for await (const [nome, h] of SH.dir.entries()) {
    if (h.kind !== 'file' || !/^pep_.+\.json$/i.test(nome)) continue;
    try {
      const f = await h.getFile();
      const c = SH.cache[nome];
      if (c && c.mod === f.lastModified && c.tam === f.size) { novos[nome] = c.dados; continue; }
      const dados = JSON.parse(await f.text());
      SH.cache[nome] = { mod: f.lastModified, tam: f.size, dados };
      novos[nome] = dados;
    } catch (e) { if (SH.remotos[nome]) novos[nome] = SH.remotos[nome]; }   // arquivo sendo gravado agora: mantém o anterior
  }
  SH.remotos = novos;
}
function mesclarRemotos() {
  let mudou = false;
  const excl = store.get('pep.chamados.excl') || {};
  const dados = Object.values(SH.remotos).filter(d => d && typeof d === 'object');
  for (const d of dados) for (const [id, ts] of Object.entries(d.excluidos || {})) if (!(String(excl[id] || '') >= String(ts))) { excl[id] = ts; mudou = true; }
  for (const d of dados) for (const c of (d.chamados || [])) {
    if (!c || !c.id) continue;
    const i = chamados.findIndex(x => x.id === c.id);
    if (i < 0) { if (!(String(excl[c.id] || '') >= String(c.atualizadoEm || ''))) { chamados.push(c); mudou = true; } }
    else if (String(c.atualizadoEm || '') > String(chamados[i].atualizadoEm || '')) { chamados[i] = c; mudou = true; }
  }
  for (const d of dados) for (const l of (d.lixeira || [])) if (l && l.chamado && l.chamado.id && !lixeira.some(x => x.chamado.id === l.chamado.id)) { lixeira.push(l); mudou = true; }
  const nl = lixeira.length;
  lixeira = lixeira.filter(l => !chamados.some(c => c.id === l.chamado.id && String(c.atualizadoEm || '') > String(excl[c.id] || '')));
  if (lixeira.length !== nl) mudou = true;
  if (mudou) store.set('pep.chamados.lixeira', lixeira);
  const antes = chamados.length;
  chamados = chamados.filter(c => !(excl[c.id] && String(excl[c.id]) >= String(c.atualizadoEm || '')));
  if (chamados.length !== antes) mudou = true;
  for (const d of dados) if (String(d.limpoAte || '') > atvLimpoAte) { atvLimpoAte = String(d.limpoAte); store.set('pep.atividades.limpoAte', atvLimpoAte); mudou = true; }
  { const n0 = atividades.length; atividades = atividades.filter(a => String(a.em) > atvLimpoAte); if (atividades.length !== n0) { store.set('pep.atividades.v1', atividades); mudou = true; } }
  const ids = new Set(atividades.map(a => a.id));
  let novasAt = false;
  for (const d of dados) for (const a of (d.atividades || [])) if (a && a.id && !ids.has(a.id) && String(a.em) > atvLimpoAte) { atividades.push(a); ids.add(a.id); novasAt = true; }
  if (novasAt) { atividades.sort((a, b) => String(a.em).localeCompare(String(b.em))); atividades = atividades.slice(-600); store.set('pep.atividades.v1', atividades); mudou = true; }
  if (mudou) { store.set('pep.chamados.excl', excl); store.set('pep.chamados.v1', chamados); }
  SH.pessoas = [...new Set(dados.map(d => d.usuario).filter(Boolean).concat(usuarioAtual() || []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return mudou;
}

/* --- backup na pasta compartilhada: cópias datadas, só acrescentadas --- */
const BK_MAX = 60;                 // cópias guardadas por pessoa
const BK_INTERVALO = 30 * 60 * 1000;
const selo2 = n => String(n).padStart(2, '0');
const carimbo = d => `${d.getFullYear()}${selo2(d.getMonth() + 1)}${selo2(d.getDate())}_${selo2(d.getHours())}${selo2(d.getMinutes())}${selo2(d.getSeconds())}`;
async function shBackup(conteudo, forcar = false) {
  const vazio = !(conteudo.chamados || []).length && !(conteudo.lixeira || []).length && !Object.keys(conteudo.trat || {}).length;
  if (vazio && !forcar) return false;                                   // nada a proteger ainda
  const sig = (conteudo.chamados || []).map(c => c.id + (c.atualizadoEm || '')).sort().join('|');
  const passou = SH.ultimoBackup ? Date.now() - SH.ultimoBackup : Infinity;
  const mudou = sig !== SH.ultimaAssinatura;
  if (!forcar && !(passou >= BK_INTERVALO || (mudou && passou >= 20000))) return false;   // mudanças: no máximo 1 cópia a cada 20 s; sem mudar: a cada 30 min
  SH.ultimaAssinatura = sig;
  const raiz = await SH.dir.getDirectoryHandle('backup', { create: true });
  const pasta = await raiz.getDirectoryHandle(slugNome(conteudo.usuario), { create: true });
  const fh = await pasta.getFileHandle(`${carimbo(new Date())}.json`, { create: true });
  const w = await fh.createWritable(); await w.write(JSON.stringify(conteudo)); await w.close();
  SH.ultimoBackup = Date.now();
  try {                              // mantém só as mais recentes
    const nomes = []; for await (const [n, h] of pasta.entries()) if (h.kind === 'file' && /\.json$/.test(n)) nomes.push(n);
    nomes.sort(); for (const n of nomes.slice(0, Math.max(0, nomes.length - BK_MAX))) await pasta.removeEntry(n);
  } catch (e) { /* limpeza é opcional */ }
  return true;
}
async function shListarBackups() {
  const out = [];
  let raiz; try { raiz = await SH.dir.getDirectoryHandle('backup'); } catch (e) { return out; }
  for await (const [pn, ph] of raiz.entries()) {
    if (ph.kind !== 'directory') continue;
    for await (const [fn, fh] of ph.entries()) {
      const m = /^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})\.json$/.exec(fn);
      if (fh.kind === 'file' && m) out.push({ pessoa: pn, nome: fn, quando: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]), fh });
    }
  }
  return out.sort((a, b) => b.quando - a.quando);
}
async function renderBackups() {
  const tb = $('#tb-bk'); if (!tb) return;
  if (SH.estado !== 'conectado') { $('#bk-wrap').hidden = true; $('#bk-vazio').hidden = false; return; }
  let lista = []; try { lista = await shListarBackups(); } catch (e) { lista = []; }
  SH.backups = lista;
  $('#bk-vazio').hidden = lista.length > 0; $('#bk-wrap').hidden = !lista.length;
  tb.innerHTML = lista.slice(0, 80).map((b, i) => `<tr><td>${esc(b.pessoa)}</td><td class="c-c">${esc(b.quando.toLocaleString('pt-BR'))}</td><td class="c-c"><button type="button" class="btn btn-claro btn-mini" data-bk="${i}">Restaurar chamados</button></td></tr>`).join('');
}
async function restaurarBackup(i) {
  const b = (SH.backups || [])[i]; if (!b) return;
  try {
    const d = JSON.parse(await (await b.fh.getFile()).text());
    const lista = (d.chamados || []).concat((d.lixeira || []).map(l => l.chamado)).filter(c => c && c.id && c.numero);
    if (!lista.length) { toast('Esta cópia não tem chamados.', 'aviso'); return; }
    if (!await confirmar('Restaurar backup', `Trazer de volta ${lista.length} chamado(s) da cópia de ${b.pessoa} em ${b.quando.toLocaleString('pt-BR')}? Chamados com o mesmo número voltam à versão da cópia; os demais não são alterados.`, 'Restaurar')) return;
    aplicarListaChamados(lista); registrar(`Restaurou ${lista.length} chamado(s) de um backup`, '', {});
    renderChamados(); toast('Chamados restaurados do backup.', 'ok');
  } catch (e) { toast('Não foi possível ler esta cópia: ' + (e.message || e), 'erro'); }
}
async function shEscrever(forcarBackup = false) {
  const eu = usuarioAtual(); if (!eu) return;
  const meus = {};
  for (const [k, v] of Object.entries(tratMeta)) if (v && v.usuario === eu) meus[k] = v;
  const conteudo = { versao: 1, usuario: eu, atualizadoEm: agoraISO(), chamados, excluidos: store.get('pep.chamados.excl') || {}, trat: meus, atividades, lixeira, limpoAte: atvLimpoAte };
  const fh = await SH.dir.getFileHandle(`pep_${slugNome(eu)}.json`, { create: true });
  const w = await fh.createWritable();
  await w.write(JSON.stringify(conteudo));
  await w.close();
  try { await shBackup(conteudo, forcarBackup); } catch (e) { console.warn('backup', e); }
}
async function shCiclo() {
  if (!SH.dir || SH.ocupado || SH.estado !== 'conectado') return;
  SH.ocupado = true;
  try {
    await shLer();
    const mudou = mesclarRemotos();
    if (SH.sujo) { SH.sujo = false; await shEscrever(); await shLer(); }
    SH.ultima = new Date(); SH.erro = '';
    if (mudou) rerenderTelas();
  } catch (e) {
    console.error(e);
    SH.sujo = true;
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'NotFoundError')) { SH.estado = 'reconectar'; SH.dir = null; }
    SH.erro = (e && e.message) || String(e);
  } finally { SH.ocupado = false; atualizarCasca(); if (!$('#view-equipe').hidden) renderEquipe(); }
}
function shAgendar() {
  SH.sujo = true;
  if (SH.estado !== 'conectado') return;
  clearTimeout(SH.agenda);
  SH.agenda = setTimeout(shCiclo, 1200);
}
function rerenderTelas() {
  const h = location.hash.replace('#', '') || 'painel';
  if (h === 'painel') renderPainel(); else if (h === 'chamados') renderChamados(); else if (h === 'equipe') renderEquipe(); else if (h === 'formularios') renderFormularios();
  atualizarCasca();
}

/* --- conexão --- */
const shSuportado = () => typeof window.showDirectoryPicker === 'function';
function pedirNome() {
  return new Promise(res => {
    const d = $('#dlg-user'), inp = $('#du-nome');
    inp.value = usuarioAtual(); d.hidden = false; inp.focus();
    const fim = v => { d.hidden = true; $('#du-ok').onclick = $('#du-cancelar').onclick = null; d.onkeydown = null; res(v); };
    $('#du-ok').onclick = () => { const n = inp.value.trim(); if (!n) { inp.focus(); return; } store.set('pep.usuario', n); fim(n); };
    $('#du-cancelar').onclick = () => fim('');
    d.onkeydown = e => { if (e.key === 'Escape') fim(''); if (e.key === 'Enter') $('#du-ok').click(); };
  });
}
async function shUsarPasta(handle) {
  SH.dir = handle; SH.estado = 'conectado'; SH.cache = {}; SH.sujo = true;
  clearInterval(SH.timer); SH.timer = setInterval(shCiclo, 15000);
  await shCiclo();
}
async function shConectar() {
  if (!shSuportado()) { toast('Este navegador não permite acessar a pasta. Use o Microsoft Edge ou o Google Chrome.', 'erro'); return; }
  if (!usuarioAtual() && !await pedirNome()) return;
  try {
    const h = await window.showDirectoryPicker({ id: 'pep-compartilhado', mode: 'readwrite' });
    try { await idb.set('dir', h); } catch (e) { /* sem persistência: pede de novo na próxima abertura */ }
    await shUsarPasta(h);
    toast('Pasta compartilhada conectada.', 'ok');
  } catch (e) { if (!e || e.name !== 'AbortError') toast('Não foi possível conectar a pasta: ' + ((e && e.message) || e), 'erro'); }
}
async function shReconectar() {
  let h = null;
  try { h = await idb.get('dir'); } catch (e) { h = null; }
  if (!h) return shConectar();
  try {
    let perm = await h.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') perm = await h.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { toast('Permissão negada. Escolha a pasta de novo.', 'aviso'); return shConectar(); }
    if (!usuarioAtual() && !await pedirNome()) return;
    await shUsarPasta(h);
    toast('Pasta compartilhada reconectada.', 'ok');
  } catch (e) { toast('Não foi possível reconectar: ' + ((e && e.message) || e), 'erro'); SH.estado = 'reconectar'; atualizarCasca(); }
}
async function shDesconectar() {
  if (!await confirmar('Desconectar pasta', 'Seus dados continuam neste navegador. Você deixa de ver e de compartilhar o andamento da equipe até conectar de novo.', 'Desconectar')) return;
  clearInterval(SH.timer); SH.dir = null; SH.estado = 'desconectado'; SH.remotos = {};
  try { await idb.del('dir'); } catch (e) { /* ok */ }
  atualizarCasca(); renderEquipe(); rerenderTelas();
}
async function shRestaurar() {
  if (!shSuportado()) { SH.estado = 'indisponivel'; return; }
  let h = null;
  try { h = await idb.get('dir'); } catch (e) { h = null; }
  if (!h) return;
  try {
    const perm = await h.queryPermission({ mode: 'readwrite' });
    if (perm === 'granted' && usuarioAtual()) await shUsarPasta(h); else SH.estado = 'reconectar';
  } catch (e) { SH.estado = 'reconectar'; }
  atualizarCasca();
}

function renderEquipe() {
  const est = SH.estado;
  const rot = { conectado: ['Conectada', 'pill-ok'], reconectar: ['Precisa reconectar', 'pill-neg'], desconectado: ['Não conectada', 'pill-warn'], indisponivel: ['Navegador sem suporte', 'pill-neg'] }[est];
  const e = $('#eq-estado'); e.textContent = rot[0]; e.className = 'pill ' + rot[1];
  $('#eq-texto').textContent = est === 'conectado'
    ? `Gravando em pep_${slugNome(usuarioAtual())}.json e lendo os arquivos pep_*.json das outras pessoas, a cada 15 segundos.`
    : est === 'indisponivel'
      ? 'Este navegador não consegue acessar pastas. Abra o sistema no Microsoft Edge ou no Google Chrome.'
      : 'Escolha a pasta "dados_compartilhados" que fica dentro do sistema, na rede. Todos devem escolher a mesma pasta. O sistema pede essa permissão uma vez por sessão do navegador.';
  $('#eq-nome').value = document.activeElement === $('#eq-nome') ? $('#eq-nome').value : usuarioAtual();
  $('#btn-eq-conectar').textContent = est === 'reconectar' ? '🔗 Reconectar pasta' : est === 'conectado' ? '🔗 Trocar pasta' : '🔗 Conectar pasta compartilhada';
  $('#btn-eq-conectar').disabled = est === 'indisponivel';
  $('#btn-bk-agora').addEventListener('click', async () => { try { await shEscrever(true); toast('Backup criado na pasta.', 'ok'); renderBackups(); } catch (e) { toast('Falha ao criar o backup: ' + (e.message || e), 'erro'); } });
  $('#tb-bk').addEventListener('click', e => { const b = e.target.closest('[data-bk]'); if (b) restaurarBackup(+b.dataset.bk); });
  $('#btn-eq-sync').disabled = est !== 'conectado'; $('#btn-eq-desconectar').disabled = est !== 'conectado' && est !== 'reconectar';
  $('#eq-sync').textContent = SH.erro ? 'Erro: ' + SH.erro : SH.ultima ? 'Última sincronização: ' + SH.ultima.toLocaleTimeString('pt-BR') : '';

  // resumo por pessoa
  const pessoas = new Map();
  const get = n => { n = n || '(sem nome)'; if (!pessoas.has(n)) pessoas.set(n, { n, trat: 0, form: 0, ab: 0, conc: 0, ult: '' }); return pessoas.get(n); };
  const imobs = new Map();
  const juntar = t => { for (const [k, v] of Object.entries(t || {})) { const a = imobs.get(k); if (!a || String(v.em) > String(a.em)) imobs.set(k, v); } };
  juntar(tratMeta); Object.values(SH.remotos).forEach(d => juntar(d && d.trat));
  for (const v of imobs.values()) { if (v.estado === 'Descartado') continue; const g = get(v.usuario); if (v.estado === 'Formulário gerado') g.form++; else g.trat++; }
  for (const c of chamados) { const g = get(c.autor || c.criadoPor || c.responsavel); if (chAtivo(c)) g.ab++; else if (c.status === 'Concluído') g.conc++; }
  for (const a of atividades) { const g = get(a.usuario); if (String(a.em) > g.ult) g.ult = a.em; }
  const lista = [...pessoas.values()].sort((a, b) => String(b.ult).localeCompare(String(a.ult)));
  $('#eq-vazio').hidden = lista.length > 0; $('#eq-wrap').hidden = !lista.length;
  $('#tb-eq').innerHTML = lista.map(g => `<tr><td><b>${esc(g.n)}</b>${g.n === usuarioAtual() ? ' <span class="pill pill-info">você</span>' : ''}</td><td class="c-c">${g.trat}</td><td class="c-c">${g.form}</td><td class="c-c">${g.ab}</td><td class="c-c">${g.conc}</td><td class="c-c">${g.ult ? esc(new Date(g.ult).toLocaleString('pt-BR')) : ''}</td></tr>`).join('');
  const rec = [...atividades].sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 120);
  $('#ativ-wrap').hidden = !rec.length;
  $('#tb-ativ').innerHTML = rec.map(a => `<tr><td class="c-c">${esc(new Date(a.em).toLocaleString('pt-BR'))}</td><td>${esc(a.usuario)}</td><td>${esc(a.acao)}</td><td class="mono">${esc(a.imob || '')}</td><td class="mono">${esc(a.objeto || '')}</td><td class="c-r mono">${a.valor != null && a.valor !== '' ? fmt(a.valor) : ''}</td></tr>`).join('');
}
function atualizarSideEquipe() {
  const el = $('#side-eq'); if (!el) return;
  const n = Object.keys(SH.remotos).length;
  el.textContent = SH.estado === 'conectado' ? `Equipe: conectada · ${n} pessoa(s)` : SH.estado === 'reconectar' ? 'Equipe: clique para reconectar' : 'Equipe: não conectada';
  $('#badge-eq').hidden = SH.estado !== 'reconectar';
}

/* ------------------------------ chamados ------------------------------ */
const CH_STATUS = ['Aberto', 'Em andamento', 'Concluído', 'Cancelado'];
let chamados = (() => { const v = store.get('pep.chamados.v1'); return (Array.isArray(v) ? v : []).map(c => Object.assign({ atualizadoEm: c.criadoEm || '' }, c)); })();
const salvarChamados = () => { store.set('pep.chamados.v1', chamados); atualizarCasca(); shAgendar(); };
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const agoraISO = () => new Date().toISOString();
const novoIdChamado = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const valorChamado = c => (c.itens || []).reduce((t, i) => t + cents(i.valor), 0) / 100;
const chAtivo = c => c.status === 'Aberto' || c.status === 'Em andamento';
const parseBR = v => { v = String(v ?? '').trim(); if (!v) return 0; if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); const n = Number(v); return Number.isFinite(n) ? n : 0; };
const classeStatus = st => st === 'Concluído' ? 'pill-ok' : st === 'Cancelado' ? 'pill-neg' : st === 'Em andamento' ? 'pill-info' : 'pill-warn';

// imobilizado -> chamado mais relevante (ativos primeiro, depois o mais recente)
function chamadoDoImob(imob) {
  const l = chamados.filter(c => (c.itens || []).some(i => i.imob === imob));
  if (!l.length) return null;
  l.sort((a, b) => (chAtivo(b) - chAtivo(a)) || String(b.abertura).localeCompare(String(a.abertura)));
  return l[0];
}
const seloChamado = imob => {
  const c = chamadoDoImob(imob);
  return c ? `<button type="button" class="pill ${classeStatus(c.status)} pill-btn" data-chamado="${esc(c.id)}" title="${esc(c.status)}">#${esc(c.numero)} · ${esc(c.status)}</button>` : '<span class="muted">—</span>';
};

function renderLixeira() {
  $('#ch-lixo-n').textContent = lixeira.length;
  const box = $('#ch-lixeira'); if (box.hidden) return;
  $('#tb-lixo').innerHTML = lixeira.length ? [...lixeira].sort((a, b) => String(b.excluidoEm).localeCompare(String(a.excluidoEm))).map(l => { const c = l.chamado; return `<tr><td><b>${esc(c.numero)}</b></td><td>${esc(c.status)}</td><td class="mono">${esc((c.itens || []).map(i => i.imob).join(', '))}</td><td class="c-r mono">${fmt(valorChamado(c))}</td><td class="c-c">${esc(new Date(l.excluidoEm).toLocaleString('pt-BR'))}</td><td>${esc(l.por || '')}</td><td><button type="button" class="btn btn-claro" data-restaurar="${esc(c.id)}">Restaurar</button></td></tr>`; }).join('') : '<tr><td colspan="7" class="c-c">Lixeira vazia.</td></tr>';
}
function restaurarChamado(id) {
  const l = lixeira.find(x => x.chamado.id === id); if (!l) return;
  const c = Object.assign({}, l.chamado, { atualizadoEm: agoraISO() });
  c.hist = (c.hist || []).concat({ em: agoraISO(), txt: 'Chamado restaurado da lixeira por ' + (usuarioAtual() || '—') });
  chamados.push(c); lixeira = lixeira.filter(x => x.chamado.id !== id);
  store.set('pep.chamados.lixeira', lixeira);
  (c.itens || []).forEach(it => registrar(`Restaurou o chamado ${c.numero}`, it.imob, { valor: it.valor }));
  salvarChamados(); renderChamados(); renderLixeira(); toast('Chamado restaurado.', 'ok');
}
function renderChamados() {
  renderLixeira();
  const f = norm($('#ch-filtro').value), st = $('#ch-status').value;
  const lista = chamados.filter(c => {
    if (st === 'ativos' ? !chAtivo(c) : (st && c.status !== st)) return false;
    if (!f) return true;
    return norm([c.numero, c.tipo, c.status, c.responsavel, c.obs, ...(c.itens || []).flatMap(i => [i.imob, i.objeto])].join(' ')).includes(f);
  }).sort((a, b) => String(b.abertura).localeCompare(String(a.abertura)) || String(b.criadoEm).localeCompare(String(a.criadoEm)));
  $('#ch-abertos').textContent = chamados.filter(c => c.status === 'Aberto').length;
  $('#ch-andamento').textContent = chamados.filter(c => c.status === 'Em andamento').length;
  $('#ch-concluidos').textContent = chamados.filter(c => c.status === 'Concluído').length;
  $('#ch-valor').textContent = fmt(chamados.filter(chAtivo).reduce((t, c) => t + valorChamado(c), 0));
  $('#ch-vazio').hidden = chamados.length > 0;
  $('#ch-wrap').hidden = !chamados.length; $('#ch-rodape').hidden = !chamados.length;
  $('#tb-cham').innerHTML = lista.map(c => {
    const it = c.itens || [];
    const objs = [...new Set(it.map(i => i.objeto).filter(Boolean))];
    return `<tr data-id="${esc(c.id)}">
      <td class="mono"><b>${esc(c.numero)}</b></td><td>${esc(c.tipo)}</td>
      <td><span class="pill ${classeStatus(c.status)}">${esc(c.status)}</span></td>
      <td class="c-c">${esc(dataBR(c.abertura))}</td>
      <td class="c-c" title="${esc(it.map(i => i.imob).join(', '))}">${it.length}</td>
      <td class="mono">${esc(objs.slice(0, 2).join(', '))}${objs.length > 2 ? ` +${objs.length - 2}` : ''}</td>
      <td class="c-r mono">${fmt(valorChamado(c))}</td><td>${esc(c.responsavel || '')}</td></tr>`;
  }).join('') || '<tr><td colspan="8" class="vazio-linha">Nenhum chamado para esse filtro.</td></tr>';
}

/* --- janela do chamado --- */
let chEdit = null;     // { c: cópia em edição, novo: bool, antes: status inicial }
const objetoDoImob = imob => { const p = estado.base && estado.base.panel.find(x => x.imob === imob); return p ? p.objeto : ''; };
function valorSugerido(imob) {
  const r = resumoForm(imob);
  if (r) return r.soma;
  const p = estado.base && estado.base.panel.find(x => x.imob === imob);
  return p ? p.saldo : 0;
}
function itemChamado(imob) { return { imob, objeto: objetoDoImob(imob), valor: valorSugerido(imob) }; }

function abrirChamado(id, pre) {
  const orig = id ? chamados.find(c => c.id === id) : null;
  const c = orig ? JSON.parse(JSON.stringify(orig)) : Object.assign({
    id: novoIdChamado(), numero: '', tipo: 'Transferência', status: 'Aberto', abertura: hojeISO(), conclusao: '',
    responsavel: store.get('pep.resp') || '', obs: '', itens: [], arquivos: [], hist: [], criadoEm: agoraISO(),
  }, pre || {});
  chEdit = { c, novo: !orig, antes: c.status };
  $('#dc-titulo').textContent = orig ? `Chamado ${c.numero}` : 'Novo chamado';
  $('#dc-numero').value = c.numero; $('#dc-tipo').value = c.tipo; $('#dc-status').value = c.status;
  $('#dc-abertura').value = c.abertura || ''; $('#dc-conclusao').value = c.conclusao || '';
  $('#dc-resp').value = c.responsavel || ''; $('#dc-obs').value = c.obs || '';
  $('#dc-imob').value = ''; $('#dc-nota').value = '';
  $('#dc-excluir').hidden = !orig;
  renderDialogoChamado();
  $('#dlg-cham').hidden = false;
  $('#dc-numero').focus();
}
function renderDialogoChamado() {
  const c = chEdit.c;
  $('#dc-tb').innerHTML = c.itens.map((i, n) => `<tr>
    <td class="mono">${esc(i.imob)}</td><td class="mono">${esc(i.objeto || '')}</td>
    <td><input class="cad-in c-r mono" data-dc-valor="${n}" value="${esc(fmt(i.valor))}" inputmode="decimal" aria-label="Valor"></td>
    <td class="c-c"><button type="button" class="btn-lixo" data-dc-rm="${n}" aria-label="Remover">🗑️</button></td></tr>`).join('')
    || '<tr><td colspan="4" class="vazio-linha">Nenhum imobilizado vinculado.</td></tr>';
  $('#dc-total').textContent = 'Total ' + fmt(valorChamado(c));
  $('#dc-arquivos').textContent = (c.arquivos && c.arquivos.length) ? 'Formulário(s) gerado(s): ' + c.arquivos.join(', ') : '';
  const h = [...c.hist].sort((a, b) => String(b.em).localeCompare(String(a.em)));
  $('#dc-hist').innerHTML = h.map(x => `<li><time>${esc(new Date(x.em).toLocaleString('pt-BR'))}</time> <span>${esc(x.txt)}</span></li>`).join('') || '<li class="muted">Sem registros ainda.</li>';
}
function lerFormChamado() {
  const c = chEdit.c;
  c.numero = $('#dc-numero').value.trim(); c.tipo = $('#dc-tipo').value; c.status = $('#dc-status').value;
  c.abertura = $('#dc-abertura').value; c.conclusao = $('#dc-conclusao').value;
  c.responsavel = $('#dc-resp').value.trim(); c.obs = $('#dc-obs').value.trim();
}
function fecharChamado() { $('#dlg-cham').hidden = true; chEdit = null; }
function anotarChamado() {
  const t = $('#dc-nota').value.trim(); if (!t) return;
  lerFormChamado();
  chEdit.c.hist.push({ em: agoraISO(), txt: t }); $('#dc-nota').value = '';
  renderDialogoChamado();
}
function adicionarImobChamado() {
  const v = chave($('#dc-imob').value);
  if (!v) return;
  if (!estado.base || !estado.base.panel.some(x => x.imob === v)) { toast('Imobilizado não encontrado no painel carregado.', 'aviso'); return; }
  if (chEdit.c.itens.some(i => i.imob === v)) { toast('Esse imobilizado já está no chamado.', 'aviso'); return; }
  chEdit.c.itens.push(itemChamado(v)); $('#dc-imob').value = '';
  lerFormChamado(); renderDialogoChamado();
}
function salvarChamado() {
  lerFormChamado();
  const c = chEdit.c;
  if (!c.numero) { toast('Informe o número do chamado.', 'aviso'); $('#dc-numero').focus(); return; }
  if (chamados.some(x => x.id !== c.id && x.numero === c.numero)) { toast(`Já existe o chamado ${c.numero}.`, 'aviso'); return; }
  if (!c.itens.length && !confirm_vazio_ok()) return;
  if (c.status === 'Concluído' && !c.conclusao) c.conclusao = hojeISO();
  if (chEdit.novo) c.hist.push({ em: agoraISO(), txt: `Chamado aberto (${c.tipo}).` });
  else if (c.status !== chEdit.antes) c.hist.push({ em: agoraISO(), txt: `Status: ${chEdit.antes} → ${c.status}` });
  c.valor = valorChamado(c);
  c.atualizadoEm = agoraISO(); c.autor = usuarioAtual() || c.autor || '';
  if (!c.criadoPor) c.criadoPor = c.autor;
  const statusAntes = chEdit.antes, eraNovo = chEdit.novo;
  const i = chamados.findIndex(x => x.id === c.id);
  if (i >= 0) chamados[i] = c; else chamados.push(c);
  if (c.responsavel) store.set('pep.resp', c.responsavel);
  if (eraNovo) c.itens.forEach(it => registrar(`Abriu chamado ${c.numero}`, it.imob, { valor: it.valor }));
  else if (c.status !== statusAntes) c.itens.forEach(it => registrar(`Chamado ${c.numero}: ${statusAntes} → ${c.status}`, it.imob, { valor: it.valor }));
  salvarChamados();
  fecharChamado();
  renderChamados(); if (!$('#view-painel').hidden) renderPainel(); if (!$('#view-form').hidden) renderFormularios();
  toast(`Chamado ${c.numero} salvo.`, 'ok');
}
const confirm_vazio_ok = () => true;
async function excluirChamado() {
  const c = chEdit && chamados.find(x => x.id === chEdit.c.id); if (!c) return;
  if (!await confirmar('Excluir chamado', `Excluir o chamado ${c.numero} e todo o seu histórico? Ele vai para a Lixeira e pode ser restaurado.`, 'Excluir')) return;
  chamados = chamados.filter(x => x.id !== c.id);
  lixeira = lixeira.filter(l => l.chamado.id !== c.id); lixeira.push({ chamado: c, excluidoEm: agoraISO(), por: usuarioAtual() }); store.set('pep.chamados.lixeira', lixeira);
  const ex = store.get('pep.chamados.excl') || {}; ex[c.id] = agoraISO(); store.set('pep.chamados.excl', ex);
  (c.itens || []).forEach(it => registrar(`Excluiu o chamado ${c.numero}`, it.imob, {}));
  salvarChamados(); fecharChamado(); renderChamados();
  if (!$('#view-painel').hidden) renderPainel(); if (!$('#view-form').hidden) renderFormularios();
  toast('Chamado excluído.', 'ok');
}

// Depois de gerar o formulário: oferece registrar o chamado já preenchido
async function ofertarChamado(res, nomesArquivos) {
  res.forEach(r => marcarTrat(r.imob, 'Formulário gerado', { arquivos: nomesArquivos, itens: r.itens, soma: r.soma, acao: 'Gerou formulário' }));
  const ja = res.filter(r => chamadoDoImob(r.imob) && chAtivo(chamadoDoImob(r.imob)));
  const txt = `Formulário gerado para ${res.length} imobilizado(s). Deseja registrar o chamado agora, com imobilizados, PEP/OI e valor já preenchidos?` +
    (ja.length ? ` Atenção: ${ja.length} deles já têm chamado em aberto.` : '');
  if (!await confirmar('Registrar chamado', txt, 'Registrar chamado')) return;
  abrirChamado(null, { itens: res.map(r => ({ imob: r.imob, objeto: r.objeto, valor: r.soma })), arquivos: nomesArquivos });
}

/* --- exportar / importar --- */
async function exportarChamadosXlsx() {
  if (!chamados.length) { toast('Não há chamados para exportar.', 'aviso'); return; }
  const cab = ['Nº CHAMADO', 'TIPO', 'STATUS', 'ABERTURA', 'CONCLUSÃO', 'RESPONSÁVEL', 'IMOBILIZADO', 'OBJETO (PEP / OI)', 'VALOR', 'FORMULÁRIO(S)', 'OBSERVAÇÃO'];
  const aoa = [cab];
  for (const c of chamados) {
    const it = (c.itens && c.itens.length) ? c.itens : [{ imob: '', objeto: '', valor: 0 }];
    for (const i of it) aoa.push([String(c.numero), c.tipo, c.status, dataBR(c.abertura), dataBR(c.conclusao), c.responsavel || '', String(i.imob), String(i.objeto || ''), Number(i.valor) || 0, (c.arquivos || []).join('; '), c.obs || '']);
  }
  const ws1 = XLSX.utils.aoa_to_sheet(aoa);
  ws1['!cols'] = [14, 16, 14, 12, 12, 18, 16, 24, 16, 36, 36].map(w => ({ wch: w }));
  const hist = [['Nº CHAMADO', 'DATA/HORA', 'REGISTRO']];
  for (const c of chamados) for (const x of [...(c.hist || [])].sort((a, b) => String(a.em).localeCompare(String(b.em)))) hist.push([String(c.numero), new Date(x.em).toLocaleString('pt-BR'), x.txt]);
  const ws2 = XLSX.utils.aoa_to_sheet(hist);
  ws2['!cols'] = [14, 20, 80].map(w => ({ wch: w }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws1, 'Chamados'); XLSX.utils.book_append_sheet(wb, ws2, 'Histórico');
  await baixarArquivo(`historico_chamados_${hojeISO()}.xlsx`, XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
}
// Importar / restaurar: vale como edição nova, vence uma exclusão antiga e tira da lixeira
function aplicarListaChamados(lista) {
  const ex = store.get('pep.chamados.excl') || {};
  for (const c0 of lista) {
    const c = Object.assign({}, c0, { atualizadoEm: agoraISO() });
    delete ex[c.id]; lixeira = lixeira.filter(l => l.chamado.id !== c.id);
    const i = chamados.findIndex(x => x.id === c.id); if (i >= 0) chamados[i] = c; else chamados.push(c);
  }
  store.set('pep.chamados.excl', ex); store.set('pep.chamados.lixeira', lixeira);
  salvarChamados();
}
async function importarChamados(file) {
  try {
    const o = JSON.parse(await file.text());
    const lista = Array.isArray(o) ? o : o.chamados;
    if (!Array.isArray(lista) || lista.some(c => !c || !c.id || !c.numero)) throw new Error('arquivo de chamados inválido');
    const novos = lista.filter(c => !chamados.some(x => x.id === c.id)).length;
    const atualiz = lista.length - novos;
    if (!await confirmar('Importar chamados', `${novos} chamado(s) novo(s) e ${atualiz} já existente(s) (serão substituídos pela versão do arquivo). Continuar?`, 'Importar')) return;
    aplicarListaChamados(lista);
    renderChamados(); toast('Chamados importados.', 'ok');
  } catch (e) { toast('Não foi possível importar: ' + (e.message || e), 'erro'); }
}

function renderImobsLista() {
  const b = estado.base; if (!b) return;
  $('#dl-imobs').innerHTML = b.panel.map(p => `<option value="${esc(p.imob)}">${esc(p.objeto)} ${esc(p.denom || '')}</option>`).join('');
}

/* ------------------------------ navegação ------------------------------ */
const PAGINAS = {
  painel: ['Painel de imobilizados', 'Imobilizados em andamento liberados para tratamento'],
  cadastros: ['Cadastros auxiliares', 'Classes, locais e centros usados nas listas de sugestão'],
  tratamento: ['Tratamento de itens', 'Ajuste, desmembre e prepare as linhas do imobilizado'],
  equipe: ['Equipe', 'Pasta compartilhada: veja o que cada pessoa está tratando e os chamados abertos'],
  chamados: ['Controle de chamados', 'Histórico dos chamados abertos por imobilizado, PEP/OI e valor'],
  formularios: ['Formulários de movimentação', 'Gere o formulário de movimentação de ativo imobilizado em XLSX'],
};
function atualizarCasca() {
  const b = estado.base;
  $('#side-dot').classList.toggle('on', !!b);
  $('#side-base').textContent = b ? 'Base carregada' : 'Sem base';
  $('#side-sub').textContent = b ? new Date(b.carregadoEm).toLocaleString('pt-BR') : 'Carregue os arquivos do mês';
  $('#chips').hidden = !b;
  if (b) { $('#chip-imobs').textContent = b.panel.length.toLocaleString('pt-BR'); $('#chip-trat').textContent = estado.salvos.size; }
  const bd = $('#badge-form');
  bd.hidden = !estado.salvos.size; bd.textContent = estado.salvos.size;
  atualizarSideEquipe();
  const nAb = chamados.filter(x => x.status === 'Aberto' || x.status === 'Em andamento').length;
  $('#badge-cham').hidden = !nAb; $('#badge-cham').textContent = nAb;
}
function mostrarView() {
  salvarAgora();
  let h = location.hash.replace('#', '');
  if (h === 'tratamento' && !T) h = 'painel';
  if (!PAGINAS[h]) h = 'painel';
  $('#view-painel').hidden = h !== 'painel';
  $('#view-trat').hidden = h !== 'tratamento';
  $('#view-form').hidden = h !== 'formularios';
  $('#view-cad').hidden = h !== 'cadastros';
  $('#view-cham').hidden = h !== 'chamados';
  $('#view-equipe').hidden = h !== 'equipe';
  $$('.nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + h ? 'page' : 'false'));
  $('#nav-trat').hidden = !T;
  $('#pagina-titulo').textContent = PAGINAS[h][0];
  $('#pagina-sub').textContent = PAGINAS[h][1];
  if (h === 'painel') renderPainel();
  if (h === 'formularios') renderFormularios();
  if (h === 'chamados') renderChamados();
  if (h === 'equipe') { renderEquipe(); renderBackups(); }
  if (h === 'cadastros') renderCadastros();
  atualizarCasca();
}

/* ------------------------------ eventos ------------------------------ */
function ligarEventos() {
  // arquivos
  const pickers = [['ativo', '#f-ativo'], ['andamento', '#f-andamento']];
  for (const [chaveArq, sel] of pickers) {
    const input = $(sel), zona = input.closest('.drop');
    const definir = f => {
      if (!f) return;
      estado.arquivos[chaveArq] = f;
      $(`#nome-${chaveArq}`).textContent = f.name;
      zona.classList.add('ok');
      $('#btn-carregar').disabled = !(estado.arquivos.ativo && estado.arquivos.andamento);
    };
    input.addEventListener('change', () => definir(input.files[0]));
    ['dragenter', 'dragover'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => zona.addEventListener(ev, e => { e.preventDefault(); zona.classList.remove('over'); }));
    zona.addEventListener('drop', e => definir(e.dataTransfer.files[0]));
  }
  $('#btn-carregar').addEventListener('click', carregarBase);
  $('#btn-esquecer').addEventListener('click', async () => {
    if (!await confirmar('Esquecer dados salvos', 'Apagar do navegador a base carregada e todos os tratamentos salvos?', 'Apagar')) return;
    store.keys('pep.').filter(k => !/^pep\.(cfg|aux\.v1|chamados\.v1|chamados\.excl|chamados\.lixeira|atividades\.limpoAte|usuario|atividades\.v1|resp)$/.test(k)).forEach(store.del);
    estado.base = null; estado.sel = null; estado.salvos.clear(); estado.formSel = null; T = null;
    location.hash = 'painel'; renderListas(); renderPainel(); mostrarView();
    status('Dados salvos apagados.', '');
  });

  // linhas: adicionar / duplicar; tipo de CC
  $('#g-tipocc').addEventListener('change', e => { estado.cfg.tipoCC = e.target.value; store.set('pep.cfg', estado.cfg); renderListas(); });
  $('#cad-filtro').addEventListener('input', () => renderCadastros());
  const cg = $('#view-cad');
  cg.addEventListener('change', e => { if (e.target.matches('.cad-in')) aoEditarCadastro(e.target); });
  cg.addEventListener('click', e => {
    const add = e.target.closest('[data-cad-add]'); if (add) { adicionarCadastro(add.dataset.cadAdd); return; }
    const del = e.target.closest('[data-cad-del]'); if (del) excluirCadastro(del.dataset.cadDel, Number(del.dataset.i));
  });
  $('#btn-cad-exportar').addEventListener('click', exportarCadastros);
  $('#btn-cad-importar').addEventListener('click', () => $('#f-cad-import').click());
  $('#f-cad-import').addEventListener('change', e => { if (e.target.files[0]) importarCadastros(e.target.files[0]); e.target.value = ''; });
  $('#btn-cad-restaurar').addEventListener('click', restaurarCadastros);
  $('#btn-add').addEventListener('click', adicionarLinha);
  $('#btn-dup').addEventListener('click', duplicarSelecionadas);

  // filtro do tratamento
  $('#t-filtro').addEventListener('input', aplicarFiltroTrat);
  $('#t-filtro-tipo').addEventListener('change', aplicarFiltroTrat);
  $('#t-filtro-limpar').addEventListener('click', () => { $('#t-filtro').value = ''; $('#t-filtro-tipo').value = ''; aplicarFiltroTrat(); });

  // equipe
  $('#btn-eq-conectar').addEventListener('click', () => (SH.estado === 'reconectar' ? shReconectar() : shConectar()));
  $('#btn-eq-sync').addEventListener('click', async () => { SH.sujo = true; await shCiclo(); toast('Sincronizado.', 'ok'); });
  $('#btn-ativ-limpar').addEventListener('click', async () => {
    if (!await confirmar('Limpar atividades', 'Apaga a lista de atividade recente para toda a equipe. Os chamados e o status dos imobilizados não mudam.', 'Limpar')) return;
    atvLimpoAte = agoraISO(); store.set('pep.atividades.limpoAte', atvLimpoAte);
    atividades = []; store.set('pep.atividades.v1', atividades); shAgendar(); renderEquipe(); toast('Atividades limpas.', 'ok');
  });
  $('#btn-eq-desconectar').addEventListener('click', shDesconectar);
  $('#eq-nome').addEventListener('change', e => {
    const n = e.target.value.trim(); if (!n) { e.target.value = usuarioAtual(); return; }
    store.set('pep.usuario', n); SH.sujo = true; toast('Nome salvo.', 'ok'); shAgendar(); renderEquipe();
  });
  $('#filtro-sit').addEventListener('change', e => { estado.filtroSit = e.target.value; renderPainel(); });
  $('#filtro-pessoa').addEventListener('change', e => { estado.filtroPessoa = e.target.value; renderPainel(); });
  window.addEventListener('focus', () => { if (SH.estado === 'conectado') shCiclo(); });

  // chamados
  $('#ch-filtro').addEventListener('input', renderChamados);
  $('#ch-status').addEventListener('change', renderChamados);
  $('#btn-ch-novo').addEventListener('click', () => abrirChamado(null));
  $('#btn-ch-xlsx').addEventListener('click', exportarChamadosXlsx);
  $('#btn-ch-json').addEventListener('click', () => baixarArquivo(`chamados_${hojeISO()}.json`, JSON.stringify({ versao: 1, chamados }, null, 2)));
  $('#btn-ch-lixo').addEventListener('click', () => { const b = $('#ch-lixeira'); b.hidden = !b.hidden; renderLixeira(); });
  $('#tb-lixo').addEventListener('click', e => { const b = e.target.closest('[data-restaurar]'); if (b) restaurarChamado(b.dataset.restaurar); });
  $('#btn-ch-import').addEventListener('click', () => $('#f-ch-import').click());
  $('#f-ch-import').addEventListener('change', e => { if (e.target.files[0]) importarChamados(e.target.files[0]); e.target.value = ''; });
  $('#tb-cham').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) abrirChamado(tr.dataset.id); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-chamado]'); if (b) { e.stopPropagation(); abrirChamado(b.dataset.chamado); } }, true);
  $('#btn-form-chamado').addEventListener('click', () => {
    const res = [...estado.formSel].map(resumoForm).filter(Boolean);
    if (res.length) abrirChamado(null, { itens: res.map(r => ({ imob: r.imob, objeto: r.objeto, valor: r.soma })) });
  });
  $('#dc-cancelar').addEventListener('click', fecharChamado);
  $('#dc-salvar').addEventListener('click', salvarChamado);
  $('#dc-excluir').addEventListener('click', excluirChamado);
  $('#dc-add').addEventListener('click', adicionarImobChamado);
  $('#dc-imob').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); adicionarImobChamado(); } });
  $('#dc-nota-add').addEventListener('click', anotarChamado);
  $('#dc-nota').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); anotarChamado(); } });
  $('#dc-status').addEventListener('change', () => { if ($('#dc-status').value === 'Concluído' && !$('#dc-conclusao').value) $('#dc-conclusao').value = hojeISO(); });
  $('#dlg-cham').addEventListener('keydown', e => { if (e.key === 'Escape') fecharChamado(); });
  $('#dc-tb').addEventListener('change', e => { const n = e.target.dataset.dcValor; if (n == null) return; chEdit.c.itens[Number(n)].valor = parseBR(e.target.value); lerFormChamado(); renderDialogoChamado(); });
  $('#dc-tb').addEventListener('click', e => { const b = e.target.closest('[data-dc-rm]'); if (b) { lerFormChamado(); chEdit.c.itens.splice(Number(b.dataset.dcRm), 1); renderDialogoChamado(); } });

  // excluir formulários (tratamentos salvos)
  $('#btn-form-excluir').addEventListener('click', () => excluirFormularios([...estado.formSel]));

  // formulários
  $('#btn-gerar').addEventListener('click', () => { if (!T) return; gravarTratamento(); gerarFormularios([T.imob]); });
  $('#btn-form-gerar').addEventListener('click', () => gerarFormularios([...estado.formSel]));
  $('#btn-form-todos').addEventListener('click', () => {
    const todos = [...estado.salvos];
    estado.formSel = (estado.formSel && estado.formSel.size === todos.length) ? new Set() : new Set(todos);
    renderFormularios();
  });
  $('#tb-form').addEventListener('change', e => {
    const i = e.target.dataset.sel; if (!i) return;
    if (e.target.checked) estado.formSel.add(i); else estado.formSel.delete(i);
    renderFormularios();
  });
  $('#tb-form').addEventListener('click', e => {
    const b = e.target.closest('[data-abrir]'); if (b) { abrirTratamento(b.dataset.abrir); return; }
    const x = e.target.closest('[data-excluir]'); if (x) excluirFormularios([x.dataset.excluir]);
  });
  $('#f-max').addEventListener('input', renderFormularios);

  // painel
  $('#filtro').addEventListener('input', e => { estado.filtro = e.target.value; renderPainel(); });
  $$('[data-sort]').forEach(b => b.addEventListener('click', () => ordenarPor(b.dataset.sort)));
  $$('#painel-corpo th[data-ord]').forEach(th => th.addEventListener('click', () => ordenarPor(th.dataset.ord)));
  $('#tb-painel').addEventListener('click', e => {
    const tr = e.target.closest('tr[data-imob]'); if (!tr) return;
    estado.sel = tr.dataset.imob;
    $$('#tb-painel tr.sel').forEach(x => x.classList.remove('sel'));
    tr.classList.add('sel');
    $('#btn-abrir').disabled = false;
  });
  $('#tb-painel').addEventListener('dblclick', e => {
    const tr = e.target.closest('tr[data-imob]'); if (tr) abrirTratamento(tr.dataset.imob);
  });
  $('#btn-abrir').addEventListener('click', () => { if (estado.sel) abrirTratamento(estado.sel); });

  // tratamento: cabeçalho geral
  const gmap = { '#g-classe': 'classe', '#g-ativo': 'ativo', '#g-ccdep': 'ccDep', '#g-ccresp': 'ccResp', '#g-local': 'local' };
  for (const [sel, k] of Object.entries(gmap)) {
    $(sel).addEventListener('change', e => {
      if (!T) return;
      T.geral[k] = e.target.value.trim();
      if (k === 'ccResp') { estado.cfg.ccResp = T.geral.ccResp; store.set('pep.cfg', estado.cfg); }
      if (k === 'local') { estado.cfg.local = T.geral.local; store.set('pep.cfg', estado.cfg); }
      salvarTratamento();
    });
  }
  $('#cfg-vamodulo').addEventListener('change', e => { estado.cfg.vaModulo = e.target.checked; store.set('pep.cfg', estado.cfg); });
  $('#cfg-termos').addEventListener('change', e => { estado.cfg.termosIgnorados = e.target.value; store.set('pep.cfg', estado.cfg); });

  // tratamento: tabela
  const tb = $('#tb-trat');
  tb.addEventListener('change', e => { const el = e.target.closest('[data-k]'); if (el && el.tagName !== 'TD') aoEditarCelula(el); });
  tb.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input.num')) e.target.select(); });
  tb.addEventListener('click', e => {
    const td = e.target.closest('td.c-ord'); if (!td) return;
    const id = td.closest('tr').dataset.id;
    const idx = T.rows.findIndex(r => r._id === id);
    if (e.shiftKey && T.ancora != null) {
      const [a, b] = [Math.min(T.ancora, idx), Math.max(T.ancora, idx)];
      if (!e.ctrlKey && !e.metaKey) T.sel.clear();
      const trs = $$('#tb-trat tr');
      for (let i = a; i <= b; i++) if (!(trs[i] && trs[i].hidden)) T.sel.add(T.rows[i]._id);
    } else if (e.ctrlKey || e.metaKey) {
      T.sel.has(id) ? T.sel.delete(id) : T.sel.add(id); T.ancora = idx;
    } else {
      const so = T.sel.size === 1 && T.sel.has(id);
      T.sel.clear(); if (!so) T.sel.add(id); T.ancora = idx;
    }
    refreshInputs(); atualizarTotais();
  });

  // tratamento: botões
  $('#btn-voltar').addEventListener('click', () => { location.hash = 'painel'; });
  $('#btn-desmembrar').addEventListener('click', desmembrar);
  $('#btn-preencher').addEventListener('click', preencherVazios);
  $('#btn-massa').addEventListener('click', () => abrirMassa());
  $('#th-trat').addEventListener('click', e => { const th = e.target.closest('[data-ordenar]'); if (th) ordenarTrat(th.dataset.ordenar); });
  $('#th-trat').addEventListener('dblclick', e => { const th = e.target.closest('[data-ordenar]'); if (th && th.dataset.ordenar !== 'ord') { e.preventDefault(); abrirMassa(th.dataset.ordenar); } });
  ['#dm-campo'].forEach(id => $(id).addEventListener('change', configurarCampoMassa));
  ['#dm-escopo', '#dm-vazios'].forEach(id => $(id).addEventListener('change', massaPrevia));
  $('#dm-atual').addEventListener('input', massaPrevia);
  $('#btn-val').addEventListener('click', aplicarVAL);
  $('#btn-excluir').addEventListener('click', excluirSelecionadas);
  $('#btn-nf').addEventListener('click', ajustarNF);
  $('#btn-exportar').addEventListener('click', exportarPre);
  $('#btn-importar').addEventListener('click', () => $('#f-importar').click());
  $('#f-importar').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importarPre(f); });
  $('#btn-recarregar').addEventListener('click', async () => {
    if (!await confirmar('Recarregar do andamento', 'Descartar as alterações deste tratamento e montar a tabela de novo a partir do andamento?', 'Recarregar')) return;
    store.del('pep.trat.v1.' + T.imob); estado.salvos.delete(T.imob);
    abrirTratamento(T.imob, true);
    toast('Tabela recarregada do andamento.', 'ok');
  });

  window.addEventListener('hashchange', mostrarView);
  window.addEventListener('pagehide', salvarAgora);
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvarAgora(); });
}

/* ------------------------------ início ------------------------------ */
function iniciar() {
  store.keys('pep.trat.v1.').forEach(k => estado.salvos.add(k.replace('pep.trat.v1.', '')));
  const salva = store.get('pep.base.v3');
  if (salva && salva.panel) {
    estado.base = salva;
    status(`Base restaurada deste navegador (${salva.panel.length} imobilizados). Para atualizar, escolha os dois arquivos e carregue de novo.`, 'ok');
  }
  ligarEventos();
  renderListas();
  renderPainel();
  if (location.hash === '#tratamento') location.hash = 'painel';
  mostrarView();
  shRestaurar().then(() => { atualizarCasca(); if (SH.estado === 'conectado') rerenderTelas(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

// exposto para testes
window.__pep = { normalizarNF, ratear, estado, SH, shUsarPasta, shCiclo, marcarTrat, situacaoDe, get chamados() { return chamados; }, get T() { return T; } };
})();
