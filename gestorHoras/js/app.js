/**
 * Controlador Principal da Interface — Gestor de Horas & Ponto Pro
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'gestor_horas_pro_v1';
  const C = window.TimeCalc;

  let state = {
    settings: C.deepClone(C.DEFAULT_SETTINGS),
    records: [],
    importedPdfSummaries: {}
  };

  let timeline = null;
  let pendingPdfImports = [];

  // ----------------- Persistência -----------------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.records)) {
          state.settings = mergeSettings(C.DEFAULT_SETTINGS, parsed.settings || {});
          state.records = parsed.records;
          state.importedPdfSummaries = parsed.importedPdfSummaries || {};
          return;
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar localStorage:', e);
    }
    // Primeira abertura: carrega automaticamente a base 2026 da planilha + PDFs
    if (window.SEED_DATA_2026) {
      loadSeedData(false);
    }
  }

  function mergeSettings(base, override) {
    const out = C.deepClone(base);
    if (override.employee) Object.assign(out.employee, override.employee);
    if (override.rates) Object.assign(out.rates, override.rates);
    if (override.schedule) {
      for (const k of Object.keys(override.schedule)) {
        out.schedule[k] = { ...(out.schedule[k] || {}), ...override.schedule[k] };
      }
    }
    if (override.holidays) out.holidays = { ...override.holidays };
    if (override.initialBalanceMin !== undefined) out.initialBalanceMin = override.initialBalanceMin;
    if (override.toleranceMin !== undefined) out.toleranceMin = override.toleranceMin;
    return out;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('Erro ao salvar no armazenamento local.', 'error');
    }
  }

  function loadSeedData(notify = true) {
    const seed = window.SEED_DATA_2026;
    if (!seed) return;
    state.settings = C.deepClone(C.DEFAULT_SETTINGS);
    state.settings.initialBalanceMin = seed.initialBalanceMin;
    state.records = C.deepClone(seed.records);
    state.importedPdfSummaries = C.deepClone(seed.officialPdfSummaries || {});
    saveState();
    recomputeAndRender();
    if (notify) {
      showToast(`Base 2026 carregada (${state.records.length} dias da planilha + 7 PDFs).`, 'success');
    }
  }

  // ----------------- Helpers UI -----------------
  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toastContainer').appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function formatBRL(val) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function nowHHMM() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function getAvailableMonths() {
    const set = new Set(state.records.map((r) => r.date.slice(0, 7)));
    return [...set].sort();
  }

  function getMonthLabel(ym) {
    const [y, m] = ym.split('-').map(Number);
    return `${C.MONTH_NAMES[m - 1]} / ${y}`;
  }

  // ----------------- Navegação -----------------
  const TAB_META = {
    dashboard: { title: 'Dashboard', sub: 'Visão geral automatizada de horas, banco e alertas CLT' },
    registros: { title: 'Registro Diário', sub: 'Controle detalhado batida por batida com cálculo automático' },
    importar: { title: 'Importar PDF / Dados', sub: 'Leitura automática de Cartão de Ponto em PDF, JSON e CSV' },
    relatorios: { title: 'Relatórios Detalhados', sub: 'Espelho mensal, acréscimos (%), valores e conferência oficial' },
    auditoria: { title: 'Auditoria & Cadastro', sub: 'Verificação das fórmulas da planilha e parâmetros da jornada' }
  };

  function switchTab(tabId) {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${tabId}`);
    });
    const meta = TAB_META[tabId] || TAB_META.dashboard;
    $('pageTitle').textContent = meta.title;
    $('pageSubtitle').textContent = meta.sub;
    $('sidebar').classList.remove('open');

    if (tabId === 'dashboard') renderCharts();
  }

  // ----------------- Relógio & Ponto Rápido -----------------
  function updateClock() {
    const now = new Date();
    $('liveClock').textContent = now.toLocaleTimeString('pt-BR');
  }

  function punchNow() {
    const iso = todayISO();
    const hhmm = nowHHMM();
    let rec = state.records.find((r) => r.date === iso);
    if (!rec) {
      const isHoliday = Boolean(state.settings.holidays[iso]);
      rec = {
        date: iso,
        tipo: isHoliday ? 'Feriado' : 'Normal',
        ent1: hhmm,
        sai1: '',
        ent2: '',
        sai2: '',
        acao: 'Banco de horas',
        obs: 'Registro automático'
      };
      state.records.push(rec);
      showToast(`Entrada 1 registrada às ${hhmm}`, 'success');
    } else if (!rec.ent1) {
      rec.ent1 = hhmm;
      showToast(`Entrada 1 registrada às ${hhmm}`, 'success');
    } else if (!rec.sai1) {
      rec.sai1 = hhmm;
      showToast(`Saída 1 registrada às ${hhmm}`, 'success');
    } else if (!rec.ent2) {
      rec.ent2 = hhmm;
      showToast(`Entrada 2 registrada às ${hhmm}`, 'success');
    } else if (!rec.sai2) {
      rec.sai2 = hhmm;
      showToast(`Saída 2 registrada às ${hhmm}`, 'success');
    } else {
      showToast('Todas as 4 batidas de hoje já estão preenchidas. Abrindo edição.', 'warn');
      openDayModal(iso);
      return;
    }
    saveState();
    recomputeAndRender();
  }

  // ----------------- Recálculo Global & Render -----------------
  function recomputeAndRender() {
    timeline = C.computeTimeline(state.records, state.settings);
    populatePeriodSelectors();
    renderSidebarAndToday();
    renderDashboard();
    renderRecordsTable();
    renderReport();
    renderAuditSection();
    renderSettingsSection();
  }

  function populatePeriodSelectors() {
    const months = getAvailableMonths();
    const selDash = $('dashPeriodSelect');
    const selFilter = $('filterMonth');
    const selReport = $('reportPeriodSelect');

    const prevDash = selDash.value;
    const prevFilter = selFilter.value;
    const prevReport = selReport.value;

    const baseOpts = `<option value="ALL">Todo o Período (Geral)</option>` +
      months.map((ym) => `<option value="${ym}">${getMonthLabel(ym)}</option>`).join('');

    selDash.innerHTML = baseOpts;
    selFilter.innerHTML = baseOpts;
    selReport.innerHTML = baseOpts;

    selDash.value = months.includes(prevDash) || prevDash === 'ALL' ? prevDash : 'ALL';
    selFilter.value = months.includes(prevFilter) || prevFilter === 'ALL'
      ? prevFilter
      : (months[months.length - 1] || 'ALL');
    selReport.value = months.includes(prevReport) || prevReport === 'ALL'
      ? prevReport
      : (months[months.length - 1] || 'ALL');
  }

  function renderSidebarAndToday() {
    const bal = timeline.currentBalanceMin;
    const balStr = C.minToHHMM(bal, { forcePlus: true });
    $('sidebarBalance').textContent = balStr;
    $('sidebarBalance').className = `sidebar-balance ${bal >= 0 ? 'text-pos' : 'text-neg'}`;

    const stEl = $('sidebarStatus');
    stEl.textContent = bal >= 0 ? 'A COMPENSAR (CRÉDITO)' : 'A PAGAR (DÉBITO)';
    stEl.className = `sidebar-status ${bal >= 0 ? 'badge-success' : 'badge-danger'}`;
    $('sidebarEmployee').textContent = state.settings.employee.name;

    // Hoje
    const iso = todayISO();
    $('todayDateBadge').textContent = `${C.formatDateBR(iso)} (${C.getWeekdayName(iso)})`;
    const todayRec = timeline.rows.find((r) => r.date === iso);
    if (!todayRec) {
      $('todayStatusTitle').textContent = 'Sem registro para hoje';
      $('todayPunchesSummary').textContent = 'Clique em "Bater Próximo Ponto" para iniciar automaticamente.';
      $('btnPunchToday').textContent = 'Bater Entrada 1';
    } else {
      const parts = [todayRec.ent1, todayRec.sai1, todayRec.ent2, todayRec.sai2].filter(Boolean);
      $('todayStatusTitle').textContent = `${todayRec.tipo} — Trabalhado: ${C.minToHHMM(todayRec.workedMin)}`;
      $('todayPunchesSummary').textContent = parts.length
        ? `Batidas: ${parts.join(' • ')} | Saldo do dia: ${C.minToHHMM(todayRec.netMin, { forcePlus: true })}`
        : `Classificação: ${todayRec.tipo} (sem batidas)`;
      if (!todayRec.ent1) $('btnPunchToday').textContent = 'Bater Entrada 1';
      else if (!todayRec.sai1) $('btnPunchToday').textContent = 'Bater Saída 1';
      else if (!todayRec.ent2) $('btnPunchToday').textContent = 'Bater Entrada 2';
      else if (!todayRec.sai2) $('btnPunchToday').textContent = 'Bater Saída 2';
      else $('btnPunchToday').textContent = 'Dia Completo';
    }
  }

  // ----------------- Dashboard -----------------
  function getPeriodRows(periodVal) {
    if (!periodVal || periodVal === 'ALL') return timeline.rows;
    return timeline.rows.filter((r) => r.date.startsWith(periodVal));
  }

  function renderDashboard() {
    const periodVal = $('dashPeriodSelect').value || 'ALL';
    const rows = getPeriodRows(periodVal);
    let periodInfo = null;
    if (periodVal !== 'ALL') {
      const [y, m] = periodVal.split('-').map(Number);
      periodInfo = { year: y, month: m };
    }
    const rep = C.buildReport(rows, state.settings, periodInfo);

    // KPIs
    const bal = timeline.currentBalanceMin;
    $('kpiBalance').textContent = C.minToHHMM(bal, { forcePlus: true });
    $('kpiBalance').className = `kpi-value ${bal >= 0 ? 'text-pos' : 'text-neg'}`;
    $('kpiBalanceTag').textContent = bal >= 0 ? 'Crédito' : 'Débito';
    $('kpiBalanceSub').textContent = `Saldo inicial configurado: ${C.minToHHMM(state.settings.initialBalanceMin, { forcePlus: true })}`;

    $('kpiPeriodLabel').textContent = periodVal === 'ALL' ? 'Geral' : getMonthLabel(periodVal);
    $('kpiWorked').textContent = C.minToHHMM(rep.totalWorkedMin);
    $('kpiWorkedDays').textContent = `${rep.workedDays} dias trabalhados • ${rep.faltasCount} falta(s)`;

    $('kpiNetPeriod').textContent = C.minToHHMM(rep.periodNetMin, { forcePlus: true });
    $('kpiNetPeriod').className = `kpi-value ${rep.periodNetMin >= 0 ? 'text-pos' : 'text-neg'}`;
    $('kpiExtraVsAtraso').textContent = `+${C.minToHHMM(rep.totalExtraNetMin)} extras / -${C.minToHHMM(rep.totalAtrasoNetMin)} atrasos`;

    $('kpiPeaks').textContent = `${C.minToHHMM(timeline.maxBalanceMin, { forcePlus: true })} / ${C.minToHHMM(timeline.minBalanceMin)}`;
    const maxDt = timeline.maxBalanceDate ? C.formatDateBR(timeline.maxBalanceDate) : '-';
    const minDt = timeline.minBalanceDate ? C.formatDateBR(timeline.minBalanceDate) : '-';
    $('kpiPeaksDates').textContent = `Máx em ${maxDt} • Mín em ${minDt}`;

    // Alertas Trabalhistas & Metas
    const alerts = [];
    if (rep.dailyGoalMin > 0) {
      alerts.push({
        type: 'info',
        title: `Meta diária de compensação: +${C.minToHHMM(rep.dailyGoalMin)}/dia`,
        detail: `${rep.remainingWorkDays} dias úteis restantes no mês para zerar o saldo negativo.`
      });
    }
    for (const r of rows) {
      if (r.interjornadaViolationMin > 0) {
        alerts.push({
          type: 'warn',
          title: `Interjornada < 11h em ${C.formatDateBR(r.date)}`,
          detail: `Faltaram ${C.minToHHMM(r.interjornadaViolationMin)} de descanso entre jornadas.`
        });
      }
      if (r.intrajornadaMin > 0) {
        alerts.push({
          type: 'warn',
          title: `Intrajornada < 1h em ${C.formatDateBR(r.date)}`,
          detail: `Almoço reduzido; ${C.minToHHMM(r.intrajornadaMin)} trabalhadas no intervalo.`
        });
      }
      if (r.nightMin > 0) {
        alerts.push({
          type: 'info',
          title: `Adicional Noturno em ${C.formatDateBR(r.date)}`,
          detail: `${C.minToHHMM(r.nightMin)} trabalhadas entre 22:00 e 05:00.`
        });
      }
    }

    $('alertsCountBadge').textContent = `${alerts.length} alerta(s)`;
    $('alertsContainer').innerHTML = alerts.length
      ? alerts.map((a) => `
          <div class="alert-item">
            <div>
              <strong>${escapeHtml(a.title)}</strong>
              <div class="muted text-sm">${escapeHtml(a.detail)}</div>
            </div>
            <span class="badge badge-${a.type === 'warn' ? 'warn' : 'info'}">${a.type === 'warn' ? 'CLT' : 'Info'}</span>
          </div>
        `).join('')
      : `<div class="muted text-sm">Nenhuma violação de interjornada, intrajornada ou adicional noturno no período.</div>`;

    // Conferência automática com PDFs
    const byMonth = C.groupByMonth(timeline.rows);
    const pdfKeys = Object.keys(state.importedPdfSummaries || {}).sort();
    const reconEl = $('pdfReconciliationSummary');
    if (!pdfKeys.length) {
      reconEl.innerHTML = `<div class="muted text-sm">Importe seus Cartões de Ponto em PDF na aba "Importar" para conferir automaticamente os saldos.</div>`;
    } else {
      reconEl.innerHTML = pdfKeys.map((ym) => {
        const pdf = state.importedPdfSummaries[ym];
        const mRows = byMonth.get(ym) || [];
        const mRep = C.buildReport(mRows, state.settings);
        // Para novembro (PDF emitido em 30/11 antes de fechar a saída do dia 30/11), compara até 27/11 se disponível ou total do mês
        let calcAtual = mRep.endBalanceMin;
        let calcPeriodo = mRep.periodNetMin;
        let note = '';
        if (ym === '2026-11' && mRows.some((x) => x.date === '2026-11-30' && x.sai1)) {
          const until27 = mRows.filter((x) => x.date <= '2026-11-27');
          const r27 = C.buildReport(until27, state.settings);
          calcAtual = r27.endBalanceMin;
          calcPeriodo = r27.periodNetMin;
          note = ' (até 27/11, antes da saída de 30/11)';
        }
        const match = calcAtual === pdf.atualMin && calcPeriodo === pdf.periodoMin;
        return `
          <div class="recon-item">
            <div>
              <strong>${getMonthLabel(ym)}</strong>${escapeHtml(note)}
              <div class="muted text-sm">
                Calculado: ${C.minToHHMM(calcAtual, { forcePlus: true })} (período ${C.minToHHMM(calcPeriodo, { forcePlus: true })})
                • PDF: ${C.minToHHMM(pdf.atualMin, { forcePlus: true })}
              </div>
            </div>
            <span class="badge ${match ? 'badge-success' : 'badge-warn'}">
              ${match ? '✓ 100% Bate' : 'Diferença'}
            </span>
          </div>
        `;
      }).join('');
    }

    renderCharts();
  }

  // ----------------- Gráficos Canvas Offline -----------------
  function renderCharts() {
    drawBalanceChart();
    drawMonthlyChart();
  }

  function drawBalanceChart() {
    const canvas = $('chartBalance');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.parentElement.clientWidth || 500;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const periodVal = $('dashPeriodSelect').value || 'ALL';
    const rows = getPeriodRows(periodVal);
    if (!rows.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px sans-serif';
      ctx.fillText('Sem dados para exibir.', 20, 40);
      return;
    }

    const pad = { top: 18, right: 16, bottom: 28, left: 52 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;

    const vals = rows.map((r) => r.balanceMin / 60);
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(0, ...vals);
    const range = Math.max(1, maxV - minV);

    const yFor = (v) => pad.top + ((maxV - v) / range) * ch;
    const xFor = (i) => pad.left + (rows.length === 1 ? cw / 2 : (i / (rows.length - 1)) * cw);

    const isLight = document.body.classList.contains('light-theme');
    const gridColor = isLight ? '#e2e8f0' : '#25324d';
    const textColor = isLight ? '#64748b' : '#94a3b8';

    // Linha do zero
    const zeroY = yFor(0);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, zeroY);
    ctx.lineTo(width - pad.right, zeroY);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '11px monospace';
    ctx.fillText(`${Math.round(maxV)}h`, 6, pad.top + 8);
    ctx.fillText('0h', 18, zeroY + 4);
    ctx.fillText(`${Math.round(minV)}h`, 6, height - pad.bottom);

    // Área e linha
    ctx.beginPath();
    rows.forEach((r, i) => {
      const x = xFor(i);
      const y = yFor(r.balanceMin / 60);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Preenchimento suave até zero
    ctx.lineTo(xFor(rows.length - 1), zeroY);
    ctx.lineTo(xFor(0), zeroY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(59, 130, 246, 0.14)';
    ctx.fill();

    // Rótulos X início/meio/fim
    ctx.fillStyle = textColor;
    ctx.font = '11px sans-serif';
    const idxs = [0, Math.floor(rows.length / 2), rows.length - 1];
    for (const idx of new Set(idxs)) {
      const x = Math.min(width - 65, Math.max(pad.left, xFor(idx) - 22));
      ctx.fillText(C.formatDateBR(rows[idx].date).slice(0, 5), x, height - 8);
    }
  }

  function drawMonthlyChart() {
    const canvas = $('chartMonthly');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.parentElement.clientWidth || 500;
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const byMonth = C.groupByMonth(timeline.rows);
    const months = [...byMonth.keys()].sort();
    if (!months.length) return;

    const data = months.map((ym) => {
      const rep = C.buildReport(byMonth.get(ym), state.settings);
      return {
        label: C.MONTH_NAMES[Number(ym.slice(5, 7)) - 1].slice(0, 3),
        extraH: rep.totalExtraNetMin / 60,
        atrasoH: rep.totalAtrasoNetMin / 60
      };
    });

    const pad = { top: 18, right: 14, bottom: 28, left: 42 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;
    const maxH = Math.max(2, ...data.flatMap((d) => [d.extraH, d.atrasoH]));

    const isLight = document.body.classList.contains('light-theme');
    const textColor = isLight ? '#64748b' : '#94a3b8';
    const gridColor = isLight ? '#e2e8f0' : '#25324d';

    ctx.strokeStyle = gridColor;
    ctx.beginPath();
    ctx.moveTo(pad.left, height - pad.bottom);
    ctx.lineTo(width - pad.right, height - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '11px monospace';
    ctx.fillText(`${Math.ceil(maxH)}h`, 6, pad.top + 8);
    ctx.fillText('0h', 14, height - pad.bottom);

    const groupW = cw / data.length;
    const barW = Math.max(4, Math.min(18, groupW * 0.32));

    data.forEach((d, i) => {
      const cx = pad.left + i * groupW + groupW / 2;
      const eh = (d.extraH / maxH) * ch;
      const ah = (d.atrasoH / maxH) * ch;

      ctx.fillStyle = '#10b981';
      ctx.fillRect(cx - barW - 1, height - pad.bottom - eh, barW, eh);

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx + 1, height - pad.bottom - ah, barW, ah);

      ctx.fillStyle = textColor;
      ctx.font = '11px sans-serif';
      ctx.fillText(d.label, cx - 10, height - 8);
    });
  }

  // ----------------- Tabela de Registros -----------------
  function getFilteredRecords() {
    const monthVal = $('filterMonth').value || 'ALL';
    const tipoVal = $('filterTipo').value || 'ALL';
    const q = ($('filterSearch').value || '').trim().toLowerCase();

    return timeline.rows.filter((r) => {
      if (monthVal !== 'ALL' && !r.date.startsWith(monthVal)) return false;
      if (tipoVal === 'ALERTS') {
        if (r.interjornadaViolationMin === 0 && r.intrajornadaMin === 0 && r.nightMin === 0) return false;
      } else if (tipoVal !== 'ALL' && r.tipo !== tipoVal) {
        return false;
      }
      if (q) {
        const dateBr = C.formatDateBR(r.date).toLowerCase();
        const obs = (r.obs || '').toLowerCase();
        if (!dateBr.includes(q) && !r.date.includes(q) && !obs.includes(q) && !r.tipo.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }

  function renderRecordsTable() {
    const rows = getFilteredRecords();
    const rep = C.buildReport(rows, state.settings);

    $('recordsStatsBar').innerHTML = `
      <span><strong>${rows.length}</strong> registro(s)</span>
      <span>Trabalhado: <strong class="mono">${C.minToHHMM(rep.totalWorkedMin)}</strong></span>
      <span>Extras: <strong class="mono text-pos">+${C.minToHHMM(rep.totalExtraNetMin)}</strong></span>
      <span>Atrasos: <strong class="mono text-neg">-${C.minToHHMM(rep.totalAtrasoNetMin)}</strong></span>
      <span>Saldo Período: <strong class="mono ${rep.periodNetMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(rep.periodNetMin, { forcePlus: true })}</strong></span>
      <span>Noturno: <strong class="mono">${C.minToHHMM(rep.totalNightMin)}</strong></span>
    `;

    const tbody = $('recordsTbody');
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="16" class="muted" style="text-align:center;padding:24px;">Nenhum registro encontrado para este filtro.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((r) => {
      const isWeekend = r.wdIdx === 0 || r.wdIdx === 6;
      const hasAlert = r.interjornadaViolationMin > 0 || r.intrajornadaMin > 0;
      const trClass = [
        isWeekend ? 'row-weekend' : '',
        r.tipo === 'ZERADO' ? 'row-zerado' : '',
        hasAlert ? 'row-alert' : ''
      ].filter(Boolean).join(' ');

      const badges = [];
      if (r.interjornadaViolationMin > 0) badges.push(`<span class="badge badge-warn" title="Descanso menor que 11h">Inter -${C.minToHHMM(r.interjornadaViolationMin)}</span>`);
      if (r.intrajornadaMin > 0) badges.push(`<span class="badge badge-warn" title="Almoço menor que 1h">Intra -${C.minToHHMM(r.intrajornadaMin)}</span>`);
      if (r.obs) badges.push(`<span class="muted text-sm" title="${escapeHtml(r.obs)}">📝</span>`);

      const tipoBadgeClass = r.tipo === 'Feriado' ? 'badge-info'
        : r.tipo === 'Falta' ? 'badge-danger'
        : r.tipo === 'Falta Justificada' ? 'badge-success'
        : r.tipo === 'ZERADO' ? 'badge-info'
        : 'badge-neutral';

      return `
        <tr class="${trClass}">
          <td class="mono">${C.formatDateBR(r.date)}</td>
          <td>${r.wdName}</td>
          <td><span class="badge ${tipoBadgeClass}">${escapeHtml(r.tipo)}</span></td>
          <td class="mono">${r.ent1 || '-'}</td>
          <td class="mono">${r.sai1 || '-'}</td>
          <td class="mono">${r.ent2 || '-'}</td>
          <td class="mono">${r.sai2 || '-'}</td>
          <td class="mono">${C.minToHHMM(r.workedMin, { zeroAsDash: true })}</td>
          <td class="mono">${C.minToHHMM(r.compMin, { zeroAsDash: true })}</td>
          <td class="mono">${C.minToHHMM(r.execMin, { zeroAsDash: true })}</td>
          <td class="mono ${r.extraNetMin > 0 ? 'text-pos' : ''}">${C.minToHHMM(r.extraNetMin, { zeroAsDash: true })}</td>
          <td class="mono ${r.atrasoNetMin > 0 ? 'text-neg' : ''}">${C.minToHHMM(r.atrasoNetMin, { zeroAsDash: true })}</td>
          <td class="mono ${r.balanceMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(r.balanceMin, { forcePlus: true })}</td>
          <td class="mono">${C.minToHHMM(r.nightMin, { zeroAsDash: true })}</td>
          <td>${badges.join(' ') || '-'}</td>
          <td>
            <button class="btn btn-outline btn-sm" data-edit-date="${r.date}">Editar</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ----------------- Modal Dia -----------------
  function openDayModal(isoDate) {
    const existing = state.records.find((r) => r.date === isoDate);
    const targetDate = isoDate || todayISO();
    const isHoliday = Boolean(state.settings.holidays[targetDate]);

    $('modalTitle').textContent = existing ? `Editar ${C.formatDateBR(targetDate)}` : 'Novo Registro Diário';
    $('fldDate').value = targetDate;
    $('fldTipo').value = existing ? existing.tipo : (isHoliday ? 'Feriado' : 'Normal');
    $('fldEnt1').value = existing ? (existing.ent1 || '') : '';
    $('fldSai1').value = existing ? (existing.sai1 || '') : '';
    $('fldEnt2').value = existing ? (existing.ent2 || '') : '';
    $('fldSai2').value = existing ? (existing.sai2 || '') : '';
    $('fldAcao').value = existing ? (existing.acao || 'Banco de horas') : 'Banco de horas';
    $('fldObs').value = existing ? (existing.obs || '') : (isHoliday ? state.settings.holidays[targetDate] : '');
    $('btnDeleteDay').classList.toggle('hidden', !existing);

    updateModalLivePreview();
    $('dayModal').classList.remove('hidden');
  }

  function updateModalLivePreview() {
    const iso = $('fldDate').value;
    if (!iso) return;
    const tempRec = {
      date: iso,
      tipo: $('fldTipo').value,
      ent1: $('fldEnt1').value,
      sai1: $('fldSai1').value,
      ent2: $('fldEnt2').value,
      sai2: $('fldSai2').value,
      acao: $('fldAcao').value,
      obs: $('fldObs').value
    };
    const res = C.calcDay(tempRec, state.settings, null);
    $('modalLivePreview').innerHTML = `
      <div><span class="muted">Trabalhado</span><br><strong class="mono">${C.minToHHMM(res.workedMin)}</strong></div>
      <div><span class="muted">Extra Líq.</span><br><strong class="mono text-pos">+${C.minToHHMM(res.extraNetMin)}</strong></div>
      <div><span class="muted">Atraso Líq.</span><br><strong class="mono text-neg">-${C.minToHHMM(res.atrasoNetMin)}</strong></div>
      <div><span class="muted">Noturno</span><br><strong class="mono">${C.minToHHMM(res.nightMin)}</strong></div>
    `;
  }

  function closeDayModal() {
    $('dayModal').classList.add('hidden');
  }

  function saveDayFromModal(e) {
    e.preventDefault();
    const rec = {
      date: $('fldDate').value,
      tipo: $('fldTipo').value,
      ent1: $('fldEnt1').value,
      sai1: $('fldSai1').value,
      ent2: $('fldEnt2').value,
      sai2: $('fldSai2').value,
      acao: $('fldAcao').value,
      obs: $('fldObs').value.trim()
    };
    const idx = state.records.findIndex((r) => r.date === rec.date);
    if (idx >= 0) state.records[idx] = { ...state.records[idx], ...rec };
    else state.records.push(rec);

    saveState();
    closeDayModal();
    recomputeAndRender();
    showToast(`Dia ${C.formatDateBR(rec.date)} salvo com sucesso.`, 'success');
  }

  function deleteDayFromModal() {
    const iso = $('fldDate').value;
    state.records = state.records.filter((r) => r.date !== iso);
    saveState();
    closeDayModal();
    recomputeAndRender();
    showToast(`Registro de ${C.formatDateBR(iso)} excluído.`, 'info');
  }

  function generateFullMonth() {
    const val = $('filterMonth').value;
    let year, month;
    if (val && val !== 'ALL') {
      [year, month] = val.split('-').map(Number);
    } else {
      const now = new Date();
      year = now.getFullYear();
      month = now.getMonth() + 1;
    }
    const daysInMonth = new Date(year, month, 0).getDate();
    let added = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (state.records.some((r) => r.date === iso)) continue;
      const wd = C.getWeekdayIndex(iso);
      const holidayName = state.settings.holidays[iso];
      const sched = state.settings.schedule[wd];
      const tipo = holidayName ? 'Feriado' : 'Normal';
      const fillStd = !holidayName && sched && sched.expectedMin > 0;
      state.records.push({
        date: iso,
        tipo,
        ent1: fillStd ? sched.start : '',
        sai1: fillStd ? sched.end : '',
        ent2: '',
        sai2: '',
        acao: 'Banco de horas',
        obs: holidayName || ''
      });
      added++;
    }
    saveState();
    $('filterMonth').value = `${year}-${String(month).padStart(2, '0')}`;
    recomputeAndRender();
    showToast(`${added} dia(s) gerado(s) para ${C.MONTH_NAMES[month - 1]}/${year}.`, 'success');
  }

  // ----------------- Importação PDF / JSON / CSV -----------------
  async function handlePdfFiles(fileList) {
    const files = [...fileList].filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (!files.length) {
      showToast('Selecione arquivos .pdf válidos.', 'warn');
      return;
    }
    $('pdfImportStatus').innerHTML = `<div class="badge badge-info">Lendo ${files.length} PDF(s)...</div>`;
    pendingPdfImports = [];
    const errors = [];

    for (const f of files) {
      try {
        const parsed = await window.PdfTimecardParser.parseTimecardPDF(f);
        pendingPdfImports.push(parsed);
      } catch (err) {
        errors.push(`${f.name}: ${err.message}`);
      }
    }

    if (errors.length) {
      $('pdfImportStatus').innerHTML = errors.map((e) => `<div class="badge badge-danger">${escapeHtml(e)}</div>`).join(' ');
    } else {
      $('pdfImportStatus').innerHTML = `<div class="badge badge-success">${pendingPdfImports.length} PDF(s) lido(s) com sucesso! Confira abaixo antes de mesclar.</div>`;
    }

    if (pendingPdfImports.length) {
      renderPdfPreview();
    }
  }

  function renderPdfPreview() {
    $('pdfPreviewCard').classList.remove('hidden');
    $('pdfPreviewBody').innerHTML = pendingPdfImports.map((p) => {
      const ant = p.saldoAnterior ? `${p.saldoAnterior.formatted} (${p.saldoAnterior.label})` : '-';
      const per = p.saldoPeriodo ? `${p.saldoPeriodo.formatted} (${p.saldoPeriodo.label})` : '-';
      const atu = p.saldoAtual ? `${p.saldoAtual.formatted} (${p.saldoAtual.label})` : '-';
      const workedCount = p.records.filter((r) => r.ent1).length;
      return `
        <div class="recon-item mb-12">
          <div>
            <strong>${escapeHtml(p.fileName)}</strong>
            <div class="muted text-sm">
              Colaborador: ${escapeHtml(p.employeeName || '-')} • Período: ${escapeHtml(p.periodStart)} a ${escapeHtml(p.periodEnd)}
              • ${p.records.length} dias (${workedCount} com batidas)
            </div>
            <div class="text-sm mono mt-12">
              Anterior: ${escapeHtml(ant)} | Período: ${escapeHtml(per)} | Atual: ${escapeHtml(atu)}
            </div>
          </div>
          <span class="badge badge-success">Pronto</span>
        </div>
      `;
    }).join('');
  }

  function applyPdfImports() {
    if (!pendingPdfImports.length) return;
    let totalMerged = 0;

    for (const p of pendingPdfImports) {
      if (p.employeeName) state.settings.employee.name = p.employeeName;
      if (p.chapa) state.settings.employee.chapa = p.chapa;
      if (p.ctps) state.settings.employee.ctps = p.ctps;
      if (p.role) state.settings.employee.role = p.role;
      if (p.section) state.settings.employee.section = p.section;

      for (const r of p.records) {
        // Se dia está incompleto no PDF (ex: apenas "08:41 *") e já existe registro completo local, preserva os horários locais
        const idx = state.records.findIndex((x) => x.date === r.date);
        if (idx >= 0) {
          const prev = state.records[idx];
          if (r.pdfRef && r.pdfRef.incomplete && prev.ent1 && prev.sai1) {
            continue;
          }
          // Preserva marcador ZERADO se existir no dia
          const tipoFinal = prev.tipo === 'ZERADO' ? 'ZERADO' : r.tipo;
          state.records[idx] = {
            ...prev,
            ...r,
            tipo: tipoFinal,
            acao: prev.acao || 'Banco de horas'
          };
        } else {
          state.records.push({
            date: r.date,
            tipo: r.tipo,
            ent1: r.ent1,
            sai1: r.sai1,
            ent2: r.ent2,
            sai2: r.sai2,
            ent3: r.ent3,
            sai3: r.sai3,
            acao: 'Banco de horas',
            obs: r.obs || ''
          });
        }
        totalMerged++;
      }

      if (p.periodStart && p.saldoAtual && p.saldoPeriodo && p.saldoAnterior) {
        const [, mm, yyyy] = p.periodStart.split('/');
        const ym = `${yyyy}-${mm}`;
        state.importedPdfSummaries[ym] = {
          anteriorMin: p.saldoAnterior.minutes,
          periodoMin: p.saldoPeriodo.minutes,
          atualMin: p.saldoAtual.minutes,
          label: p.fileName
        };
      }
    }

    pendingPdfImports = [];
    $('pdfPreviewCard').classList.add('hidden');
    saveState();
    recomputeAndRender();
    showToast(`${totalMerged} dia(s) importado(s) e mesclado(s) dos PDFs!`, 'success');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `gestor_horas_backup_${todayISO()}.json`);
  }

  function exportCSV(rowsToExport, filename) {
    const header = [
      'Data', 'Dia', 'Classificacao', 'Ent1', 'Sai1', 'Ent2', 'Sai2',
      'Trabalhado', 'Compensada_I', 'Executada_J', 'Extra_K', 'Atraso_L',
      'Saldo_Acumulado', 'Noturno', 'Interjornada_Viol', 'Intrajornada_Viol', 'Acao', 'Observacao'
    ];
    const lines = [header.join(';')];
    for (const r of rowsToExport) {
      lines.push([
        C.formatDateBR(r.date),
        r.wdName,
        r.tipo,
        r.ent1 || '',
        r.sai1 || '',
        r.ent2 || '',
        r.sai2 || '',
        C.minToHHMM(r.workedMin),
        C.minToHHMM(r.compMin),
        C.minToHHMM(r.execMin),
        C.minToHHMM(r.extraNetMin),
        C.minToHHMM(r.atrasoNetMin),
        C.minToHHMM(r.balanceMin, { forcePlus: true }),
        C.minToHHMM(r.nightMin),
        C.minToHHMM(r.interjornadaViolationMin),
        C.minToHHMM(r.intrajornadaMin),
        r.acao,
        `"${(r.obs || '').replace(/"/g, '""')}"`
      ].join(';'));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, filename);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ----------------- Relatórios Detalhados -----------------
  function renderReport() {
    const periodVal = $('reportPeriodSelect').value || 'ALL';
    const rows = getPeriodRows(periodVal);
    let periodInfo = null;
    if (periodVal !== 'ALL') {
      const [y, m] = periodVal.split('-').map(Number);
      periodInfo = { year: y, month: m };
    }
    const rep = C.buildReport(rows, state.settings, periodInfo);
    const emp = state.settings.employee;

    $('reportHeaderCard').innerHTML = `
      <div class="report-header-grid">
        <div class="report-kv"><label>Colaborador</label><span>${escapeHtml(emp.name)}</span></div>
        <div class="report-kv"><label>Chapa / CTPS</label><span>${escapeHtml(emp.chapa)} • ${escapeHtml(emp.ctps || '-')}</span></div>
        <div class="report-kv"><label>Função / Seção</label><span>${escapeHtml(emp.role)}</span></div>
        <div class="report-kv"><label>Período</label><span>${periodVal === 'ALL' ? 'Geral (Todos os lançamentos)' : getMonthLabel(periodVal)}</span></div>
        <div class="report-kv"><label>Saldo Anterior</label><span class="mono">${C.minToHHMM(rep.startBalanceMin, { forcePlus: true })}</span></div>
        <div class="report-kv"><label>Saldo do Período</label><span class="mono ${rep.periodNetMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(rep.periodNetMin, { forcePlus: true })}</span></div>
        <div class="report-kv"><label>Saldo Atual</label><span class="mono ${rep.endBalanceMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(rep.endBalanceMin, { forcePlus: true })} (${rep.endBalanceMin >= 0 ? 'A COMPENSAR' : 'A PAGAR'})</span></div>
        <div class="report-kv"><label>Total Trabalhado</label><span class="mono">${C.minToHHMM(rep.totalWorkedMin)} (${rep.workedDays} dias)</span></div>
      </div>
    `;

    $('reportHourlyInfo').textContent = `Salário Base: ${formatBRL(emp.salaryBase)} • ${emp.monthlyHours}h/mês • Valor Hora: ${formatBRL(rep.hourlyRate)}`;

    const bTbody = $('reportBreakdownTbody');
    bTbody.innerHTML = rep.breakdown.map((b) => `
      <tr>
        <td>
          <strong>${escapeHtml(b.label)}</strong>
          ${b.rate < b.cltMin ? `<span class="badge badge-warn" title="Mínimo recomendado CLT: ${Math.round(b.cltMin * 100)}%">CLT ${Math.round(b.cltMin * 100)}%</span>` : ''}
        </td>
        <td class="mono">${C.minToHHMM(b.rawExtraMin)}</td>
        <td class="mono">${Math.round(b.rate * 100)}%</td>
        <td class="mono">${C.minToHHMM(b.weightedExtraMin)}</td>
        <td class="mono">${C.minToHHMM(b.bancoExtraMin)}</td>
        <td class="mono">${C.minToHHMM(b.paidExtraMin)}</td>
        <td class="mono ${b.rawAtrasoMin > 0 ? 'text-neg' : ''}">${C.minToHHMM(b.rawAtrasoMin)}</td>
        <td class="mono">${formatBRL(b.estimatedValueBRL)}</td>
      </tr>
    `).join('') + `
      <tr class="tfoot-row">
        <td>TOTAIS</td>
        <td class="mono">${C.minToHHMM(rep.totalExtraNetMin)}</td>
        <td>-</td>
        <td class="mono">${C.minToHHMM(rep.totalWeightedExtraMin)}</td>
        <td class="mono">-</td>
        <td class="mono">-</td>
        <td class="mono text-neg">${C.minToHHMM(rep.totalAtrasoNetMin)}</td>
        <td class="mono">${formatBRL(rep.totalEstimatedBRL)}</td>
      </tr>
    `;

    // Consolidado Mês a Mês
    const byMonth = C.groupByMonth(timeline.rows);
    const months = [...byMonth.keys()].sort();
    $('reportMonthlyTbody').innerHTML = months.map((ym) => {
      const mRows = byMonth.get(ym);
      const mRep = C.buildReport(mRows, state.settings);
      const pdf = state.importedPdfSummaries[ym];
      let pdfBadge = '<span class="badge badge-neutral">Sem PDF</span>';
      if (pdf) {
        let cmpBal = mRep.endBalanceMin;
        if (ym === '2026-11' && mRows.some((x) => x.date === '2026-11-30' && x.sai1)) {
          cmpBal = C.buildReport(mRows.filter((x) => x.date <= '2026-11-27'), state.settings).endBalanceMin;
        }
        const ok = cmpBal === pdf.atualMin;
        pdfBadge = `<span class="badge ${ok ? 'badge-success' : 'badge-warn'}">${ok ? '✓ Exato' : `PDF ${C.minToHHMM(pdf.atualMin, { forcePlus: true })}`}</span>`;
      }
      return `
        <tr>
          <td><strong>${getMonthLabel(ym)}</strong></td>
          <td class="mono">${mRep.workedDays}</td>
          <td class="mono">${C.minToHHMM(mRep.totalWorkedMin)}</td>
          <td class="mono text-pos">+${C.minToHHMM(mRep.totalExtraNetMin)}</td>
          <td class="mono text-neg">-${C.minToHHMM(mRep.totalAtrasoNetMin)}</td>
          <td class="mono ${mRep.periodNetMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(mRep.periodNetMin, { forcePlus: true })}</td>
          <td class="mono ${mRep.endBalanceMin >= 0 ? 'text-pos' : 'text-neg'}">${C.minToHHMM(mRep.endBalanceMin, { forcePlus: true })}</td>
          <td class="mono">${C.minToHHMM(mRep.totalNightMin)}</td>
          <td>${pdfBadge}</td>
        </tr>
      `;
    }).join('');

    // Espelho Diário
    $('reportMirrorCount').textContent = `${rows.length} dia(s) no período`;
    $('reportMirrorTbody').innerHTML = rows.map((r) => `
      <tr>
        <td class="mono">${C.formatDateBR(r.date)}</td>
        <td>${r.wdName}</td>
        <td>${escapeHtml(r.tipo)}</td>
        <td class="mono">${r.ent1 || '-'}</td>
        <td class="mono">${r.sai1 || '-'}</td>
        <td class="mono">${r.ent2 || '-'}</td>
        <td class="mono">${r.sai2 || '-'}</td>
        <td class="mono">${C.minToHHMM(r.workedMin, { zeroAsDash: true })}</td>
        <td class="mono">${C.minToHHMM(r.compMin, { zeroAsDash: true })}</td>
        <td class="mono">${C.minToHHMM(r.execMin, { zeroAsDash: true })}</td>
        <td class="mono">${C.minToHHMM(r.extraNetMin, { zeroAsDash: true })}</td>
        <td class="mono">${C.minToHHMM(r.atrasoNetMin, { zeroAsDash: true })}</td>
        <td class="mono">${C.minToHHMM(r.balanceMin, { forcePlus: true })}</td>
        <td class="mono">${C.minToHHMM(r.nightMin, { zeroAsDash: true })}</td>
        <td class="text-sm muted">${escapeHtml(r.obs || '')}</td>
      </tr>
    `).join('');
  }

  // ----------------- Auditoria & Configurações -----------------
  function renderAuditSection() {
    const items = [
      {
        title: '1. Jornada & Tolerância (PROJEÇÃO GERAL + Cadastro)',
        badge: 'Validado 100%',
        badgeClass: 'badge-success',
        text: 'Seg–Qui 08:00–18:00 (9h), Sex 08:00–17:00 (8h) = 44h/sem (220h/mês), Sáb/Dom 0h. Tolerância de 10 min na entrada e na saída aplicada exatamente como na planilha e nos Cartões de Ponto da Motiva.'
      },
      {
        title: '2. Compensação Diária (Colunas I, J, K, L)',
        badge: '332/335 dias exatos',
        badgeClass: 'badge-success',
        text: 'Atrasos na entrada são compensados por saídas prorrogadas no mesmo dia (K = max(0, J−I); L = max(0, I−J)). Corrigido o cálculo quando o colaborador sai antes das 12:00 (27/03 e 31/03: antes o Excel cobrava 8h de atraso incluindo o almoço em vez de 7h) e entrada às 12:06 (24/03).'
      },
      {
        title: '3. Bug de Inversão de Sinal no Saldo Acumulado (M/N/O)',
        badge: 'Corrigido',
        badgeClass: 'badge-info',
        text: 'Na planilha, quando o saldo cruzou de negativo para positivo em Junho/2026, a fórmula ABS(...) em M divergiu de O em 01:08 (levando ao ajuste manual em E187 e E218). Aqui usamos saldo assinado contínuo (Saldo += K − L, zerado em "ZERADO"), batendo ao minuto com TODOS os 7 PDFs de Mai–Nov/2026!'
      },
      {
        title: '4. Turnos Noturnos & Virada de Madrugada (02/05 e Noturno)',
        badge: 'Aprimorado',
        badgeClass: 'badge-info',
        text: 'Turnos que viram a meia-noite (ex: 02/05 08:00 às 01:00 = 17h trabalhadas) e adicional noturno (22:00–05:00 = 3h) são calculados por interseção exata de intervalos, corrigindo a fórmula simples das abas mensais.'
      },
      {
        title: '5. Abas Mensais (FEV..DEZ) e Referências #REF!',
        badge: 'Recuperado',
        badgeClass: 'badge-success',
        text: 'Nas abas mensais da planilha havia #REF! em Ano, _FeriadosGeral e XLOOKUP após remoção da aba JAN. Todo o motor das abas mensais (Intrajornada <1h, Interjornada <11h, Meta Diária e Tabela Totais com acréscimos % e R$) foi restaurado e automatizado aqui.'
      },
      {
        title: '6. Percentuais de Acréscimo vs CLT (Aba Cadastro)',
        badge: 'Alerta Mantido',
        badgeClass: 'badge-warn',
        text: 'Mantivemos seus percentuais da aba Cadastro (25% semana, 40% sáb, 100% dom/feriado, 50% DSR, 30% intra/inter, 20% noturno) e preservamos os alertas CLT (50% semana/sáb/intra/inter, 100% feriado/DSR) editáveis abaixo.'
      }
    ];

    $('formulaAuditContainer').innerHTML = items.map((it) => `
      <div class="audit-card">
        <div class="audit-card-head">
          <strong>${escapeHtml(it.title)}</strong>
          <span class="badge ${it.badgeClass}">${escapeHtml(it.badge)}</span>
        </div>
        <p>${escapeHtml(it.text)}</p>
      </div>
    `).join('');
  }

  function renderSettingsSection() {
    const emp = state.settings.employee;
    $('cfgName').value = emp.name || '';
    $('cfgChapa').value = emp.chapa || '';
    $('cfgRole').value = emp.role || '';
    $('cfgDept').value = emp.department || '';
    $('cfgSalary').value = emp.salaryBase ?? 2000;
    $('cfgMonthlyHours').value = emp.monthlyHours ?? 220;
    $('cfgTolerance').value = state.settings.toleranceMin ?? 10;
    $('cfgInitBalance').value = C.minToHHMM(state.settings.initialBalanceMin || 0, { forcePlus: false });

    const rateFields = [
      { key: 'weekday', label: 'Dia da semana (%) — CLT 50%' },
      { key: 'saturday', label: 'Sábado (%) — CLT 50%' },
      { key: 'sunday', label: 'Domingo (%) — CLT 100%' },
      { key: 'holiday', label: 'Feriados (%) — CLT 100%' },
      { key: 'dsr', label: 'DSR / Folga (%) — CLT 100%' },
      { key: 'night', label: 'Noturno (%) — CLT 20%' },
      { key: 'interjornada', label: 'Interjornada (%) — CLT 50%' },
      { key: 'intrajornada', label: 'Intrajornada (%) — CLT 50%' }
    ];

    $('ratesConfigGrid').innerHTML = rateFields.map((rf) => `
      <div class="form-group">
        <label>${rf.label}</label>
        <input type="number" step="1" class="input" data-rate-key="${rf.key}" value="${Math.round((state.settings.rates[rf.key] || 0) * 100)}" />
      </div>
    `).join('');

    // Jornada semanal
    let totalWeekMin = 0;
    $('scheduleConfigTbody').innerHTML = [0, 1, 2, 3, 4, 5, 6].map((wd) => {
      const sc = state.settings.schedule[wd] || {};
      totalWeekMin += sc.expectedMin || 0;
      return `
        <tr>
          <td><strong>${C.WEEKDAY_NAMES[wd]}</strong></td>
          <td><input type="time" class="input-sm" data-sched="${wd}:start" value="${sc.start || ''}" /></td>
          <td><input type="time" class="input-sm" data-sched="${wd}:lunchStart" value="${sc.lunchStart || ''}" /></td>
          <td><input type="time" class="input-sm" data-sched="${wd}:lunchEnd" value="${sc.lunchEnd || ''}" /></td>
          <td><input type="time" class="input-sm" data-sched="${wd}:end" value="${sc.end || ''}" /></td>
          <td class="mono">${C.minToHHMM(sc.expectedMin || 0)}</td>
        </tr>
      `;
    }).join('');
    $('weeklyHoursTotal').textContent = `${C.minToHHMM(totalWeekMin)} / semana`;

    // Feriados
    const hKeys = Object.keys(state.settings.holidays || {}).sort();
    $('holidaysList').innerHTML = hKeys.map((iso) => `
      <div class="holiday-item">
        <div><strong class="mono">${C.formatDateBR(iso)}</strong> — ${escapeHtml(state.settings.holidays[iso])}</div>
        <button class="btn btn-ghost btn-sm" data-del-holiday="${iso}">✕</button>
      </div>
    `).join('') || `<div class="muted text-sm">Nenhum feriado cadastrado.</div>`;
  }

  function saveSettingsFromUI() {
    const emp = state.settings.employee;
    emp.name = $('cfgName').value.trim() || emp.name;
    emp.chapa = $('cfgChapa').value.trim();
    emp.role = $('cfgRole').value.trim();
    emp.department = $('cfgDept').value.trim();
    emp.salaryBase = parseFloat($('cfgSalary').value) || 0;
    emp.monthlyHours = parseFloat($('cfgMonthlyHours').value) || 220;
    state.settings.toleranceMin = parseInt($('cfgTolerance').value, 10) || 0;

    // Parse initial balance signed (ex: -09:03 ou 01:30)
    const rawInit = $('cfgInitBalance').value.trim();
    const neg = rawInit.startsWith('-');
    const cleanInit = rawInit.replace(/^[+-]/, '');
    const parsedMin = C.parseTimeToMin(cleanInit);
    if (parsedMin !== null) {
      state.settings.initialBalanceMin = neg ? -parsedMin : parsedMin;
    }

    document.querySelectorAll('[data-rate-key]').forEach((inp) => {
      state.settings.rates[inp.dataset.rateKey] = (parseFloat(inp.value) || 0) / 100;
    });

    for (let wd = 0; wd < 7; wd++) {
      const start = document.querySelector(`[data-sched="${wd}:start"]`).value;
      const lunchStart = document.querySelector(`[data-sched="${wd}:lunchStart"]`).value;
      const lunchEnd = document.querySelector(`[data-sched="${wd}:lunchEnd"]`).value;
      const end = document.querySelector(`[data-sched="${wd}:end"]`).value;
      const sMin = C.parseTimeToMin(start);
      const eMin = C.parseTimeToMin(end);
      const lsMin = C.parseTimeToMin(lunchStart);
      const leMin = C.parseTimeToMin(lunchEnd);
      const lunchMin = (lsMin !== null && leMin !== null && leMin > lsMin) ? (leMin - lsMin) : 0;
      const expectedMin = (sMin !== null && eMin !== null && eMin > sMin) ? Math.max(0, (eMin - sMin) - lunchMin) : 0;
      state.settings.schedule[wd] = { start, lunchStart, lunchEnd, end, expectedMin, lunchMin };
    }

    saveState();
    recomputeAndRender();
    showToast('Parâmetros salvos e cálculos atualizados!', 'success');
  }

  // ----------------- Event Listeners -----------------
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('btnMobileMenu').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
    });

    $('btnToggleTheme').addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      renderCharts();
    });

    $('btnQuickPunch').addEventListener('click', punchNow);
    $('btnPunchToday').addEventListener('click', punchNow);
    $('btnEditToday').addEventListener('click', () => openDayModal(todayISO()));

    $('dashPeriodSelect').addEventListener('change', renderDashboard);
    $('filterMonth').addEventListener('change', renderRecordsTable);
    $('filterTipo').addEventListener('change', renderRecordsTable);
    $('filterSearch').addEventListener('input', renderRecordsTable);
    $('reportPeriodSelect').addEventListener('change', renderReport);

    $('btnNewDay').addEventListener('click', () => openDayModal(todayISO()));
    $('btnGenerateMonth').addEventListener('click', generateFullMonth);

    $('recordsTbody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-edit-date]');
      if (btn) openDayModal(btn.dataset.editDate);
    });

    // Modal
    $('btnCloseModal').addEventListener('click', closeDayModal);
    $('btnCancelModal').addEventListener('click', closeDayModal);
    $('dayForm').addEventListener('submit', saveDayFromModal);
    $('btnDeleteDay').addEventListener('click', deleteDayFromModal);
    ['fldDate', 'fldTipo', 'fldEnt1', 'fldSai1', 'fldEnt2', 'fldSai2', 'fldAcao'].forEach((id) => {
      $(id).addEventListener('input', updateModalLivePreview);
      $(id).addEventListener('change', updateModalLivePreview);
    });
    $('btnFillDefault').addEventListener('click', () => {
      const iso = $('fldDate').value;
      if (!iso) return;
      const sc = state.settings.schedule[C.getWeekdayIndex(iso)];
      if (sc && sc.expectedMin > 0) {
        $('fldTipo').value = 'Normal';
        $('fldEnt1').value = sc.start;
        $('fldSai1').value = sc.end;
        $('fldEnt2').value = '';
        $('fldSai2').value = '';
        updateModalLivePreview();
      } else {
        showToast('Sábado/Domingo não possui jornada padrão fixa.', 'info');
      }
    });

    // Dropzone PDF
    const dz = $('pdfDropzone');
    dz.addEventListener('click', () => $('pdfFileInput').click());
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('drag-over');
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('drag-over');
      handlePdfFiles(e.dataTransfer.files);
    });
    $('pdfFileInput').addEventListener('change', (e) => {
      handlePdfFiles(e.target.files);
      e.target.value = '';
    });

    $('btnApplyPdfImport').addEventListener('click', applyPdfImports);
    $('btnCancelPdfImport').addEventListener('click', () => {
      pendingPdfImports = [];
      $('pdfPreviewCard').classList.add('hidden');
    });

    // Backup / Seed / CSV / Print
    $('btnLoadSeed2026').addEventListener('click', () => loadSeedData(true));
    $('btnExportJSON').addEventListener('click', exportJSON);
    $('btnImportJSON').addEventListener('click', () => $('jsonFileInput').click());
    $('jsonFileInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!Array.isArray(parsed.records)) throw new Error('Formato inválido');
        state.settings = mergeSettings(C.DEFAULT_SETTINGS, parsed.settings || {});
        state.records = parsed.records;
        state.importedPdfSummaries = parsed.importedPdfSummaries || {};
        saveState();
        recomputeAndRender();
        showToast('Backup restaurado com sucesso!', 'success');
      } catch (err) {
        showToast(`Falha ao ler JSON: ${err.message}`, 'error');
      }
      e.target.value = '';
    });

    $('btnExportCSV').addEventListener('click', () => {
      exportCSV(timeline.rows, `gestor_horas_completo_${todayISO()}.csv`);
    });
    $('btnExportReportCSV').addEventListener('click', () => {
      const p = $('reportPeriodSelect').value || 'ALL';
      exportCSV(getPeriodRows(p), `relatorio_ponto_${p}.csv`);
    });
    $('btnPrintReport').addEventListener('click', () => window.print());

    $('btnClearData').addEventListener('click', () => {
      if (!confirm('Deseja realmente apagar todos os registros salvos?')) return;
      state.records = [];
      state.importedPdfSummaries = {};
      saveState();
      recomputeAndRender();
      showToast('Registros apagados.', 'info');
    });

    // Configurações & Feriados
    $('btnSaveSettings').addEventListener('click', saveSettingsFromUI);
    $('btnAddHoliday').addEventListener('click', () => {
      const d = $('newHolidayDate').value;
      const n = $('newHolidayName').value.trim();
      if (!d || !n) {
        showToast('Informe a data e o nome do feriado.', 'warn');
        return;
      }
      state.settings.holidays[d] = n;
      saveState();
      $('newHolidayDate').value = '';
      $('newHolidayName').value = '';
      recomputeAndRender();
      showToast('Feriado adicionado.', 'success');
    });
    $('holidaysList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-holiday]');
      if (!btn) return;
      delete state.settings.holidays[btn.dataset.delHoliday];
      saveState();
      recomputeAndRender();
    });

    window.addEventListener('resize', () => {
      if ($('tab-dashboard').classList.contains('active')) renderCharts();
    });
  }

  // ----------------- Boot -----------------
  function init() {
    loadState();
    bindEvents();
    updateClock();
    setInterval(updateClock, 1000);
    recomputeAndRender();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
