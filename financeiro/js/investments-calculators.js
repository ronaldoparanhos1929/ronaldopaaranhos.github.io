/**
 * Módulos de Investimentos (Estilo Investidor10) + Tabela SAC, Price, Juros Compostos, Reserva & Metas
 * 100% Local e Offline (persiste em appState -> banco_de_dados.json / IndexedDB / LocalStorage)
 */

const INV_ASSET_CLASSES = [
  { value: 'acao', label: 'Ações Brasil', shortLabel: 'Ações', color: '#2563eb' },
  { value: 'fii', label: 'Fundos Imobiliários (FIIs)', shortLabel: 'FIIs', color: '#10b981' },
  { value: 'renda_fixa', label: 'Renda Fixa (CDB/Tesouro/LCI)', shortLabel: 'Renda Fixa', color: '#8b5cf6' },
  { value: 'etf', label: 'ETFs & Índices', shortLabel: 'ETFs', color: '#0ea5e9' },
  { value: 'bdr_stock', label: 'Exterior / BDRs / Stocks', shortLabel: 'Exterior', color: '#f59e0b' },
  { value: 'cripto', label: 'Criptomoedas', shortLabel: 'Cripto', color: '#f97316' },
  { value: 'reserva', label: 'Reserva de Emergência', shortLabel: 'Reserva', color: '#14b8a6' }
];

const INV_DIV_TYPES = [
  { value: 'dividendo', label: 'Dividendo' },
  { value: 'jcp', label: 'JCP' },
  { value: 'rendimento', label: 'Rendimento (FII/RF)' },
  { value: 'cupom', label: 'Cupom' },
  { value: 'amortizacao', label: 'Amortização' }
];

let currentInvTab = 'portfolio';
let currentInvClassFilter = 'all';
let currentCalcTab = 'financing';
let selectedFinancingPlanId = '';
let editingInvAssetId = null;

function getDefaultExtraModulesData() {
  const now = new Date();
  const y = now.getFullYear();
  const m0 = String(now.getMonth() + 1).padStart(2, '0');
  const p1 = new Date(y, now.getMonth() - 1, 15);
  const p1YM = `${p1.getFullYear()}-${String(p1.getMonth() + 1).padStart(2, '0')}`;
  return {
    investments: [
      { id: 'inv-mxrf11', ticker: 'MXRF11', name: 'Maxi Renda FII', assetClass: 'fii', sector: 'Papel / Recebíveis', broker: 'Inter Invest', quantity: 120, averagePrice: 10.18, currentPrice: 10.42, targetPct: 25 },
      { id: 'inv-hglg11', ticker: 'HGLG11', name: 'Pátria Logística FII', assetClass: 'fii', sector: 'Logística', broker: 'Inter Invest', quantity: 6, averagePrice: 158.5, currentPrice: 162.8, targetPct: 20 },
      { id: 'inv-bbas3', ticker: 'BBAS3', name: 'Banco do Brasil ON', assetClass: 'acao', sector: 'Bancos', broker: 'Nubank / NuInvest', quantity: 45, averagePrice: 26.4, currentPrice: 28.9, targetPct: 25 },
      { id: 'inv-cdb', ticker: 'CDB 110% CDI', name: 'CDB Liquidez Diária', assetClass: 'reserva', sector: 'Reserva de Emergência', broker: 'Nubank / NuInvest', quantity: 1, averagePrice: 2400, currentPrice: 2548.6, targetPct: 30, indexer: 'CDI', rate: '110% CDI' }
    ],
    investmentOrders: [
      { id: 'ord-1', assetId: 'inv-mxrf11', ticker: 'MXRF11', type: 'buy', date: `${p1YM}-10`, quantity: 120, price: 10.18, fees: 0, total: 1221.6, notes: 'Aporte inicial' }
    ],
    investmentDividends: [
      { id: 'div-1', assetId: 'inv-mxrf11', ticker: 'MXRF11', type: 'rendimento', date: `${p1YM}-15`, amount: 12.0, notes: 'R$ 0,10/cota' },
      { id: 'div-2', assetId: 'inv-bbas3', ticker: 'BBAS3', type: 'jcp', date: `${y}-${m0}-12`, amount: 19.35, notes: 'JCP trimestral' },
      { id: 'div-3', assetId: 'inv-mxrf11', ticker: 'MXRF11', type: 'rendimento', date: `${y}-${m0}-15`, amount: 12.0, notes: 'R$ 0,10/cota' }
    ],
    financingPlans: [
      {
        id: 'fin-sac-demo',
        name: 'Financiamento SAC (Exemplo)',
        system: 'sac',
        principal: 40011.6,
        rateValue: 9.5,
        ratePeriod: 'annual',
        rateConversion: 'nominal',
        installments: 60,
        startDate: `${y}-${m0}-15`,
        anticipationMode: 'reduce_installment',
        anticipations: { 1: 667.16 },
        paidInstallments: []
      },
      {
        id: 'fin-price-demo',
        name: 'Financiamento Price (Exemplo)',
        system: 'price',
        principal: 31342.42,
        rateValue: 1.15,
        ratePeriod: 'monthly',
        rateConversion: 'effective',
        installments: 47,
        startDate: `${y}-${m0}-10`,
        anticipationMode: 'reduce_term',
        anticipations: { 3: 187.93, 4: 193.59, 5: 199.42 },
        paidInstallments: []
      }
    ],
    financialGoals: [
      { id: 'goal-reserva', name: 'Reserva de Emergência (6 meses)', category: 'Segurança', targetAmount: 15000, currentAmount: 2548.6, monthlyContribution: 500, color: '#10b981' },
      { id: 'goal-quitacao', name: 'Fundo para Amortizar Financiamento', category: 'Quitação', targetAmount: 8000, currentAmount: 1200, monthlyContribution: 350, color: '#2563eb' }
    ]
  };
}

function ensureExtraModulesState(state) {
  if (!state) return;
  const defs = getDefaultExtraModulesData();
  if (!Array.isArray(state.investments)) state.investments = defs.investments;
  if (!Array.isArray(state.investmentOrders)) state.investmentOrders = defs.investmentOrders;
  if (!Array.isArray(state.investmentDividends)) state.investmentDividends = defs.investmentDividends;
  if (!Array.isArray(state.financingPlans)) state.financingPlans = defs.financingPlans;
  if (!Array.isArray(state.financialGoals)) state.financialGoals = defs.financialGoals;
  if (!selectedFinancingPlanId && state.financingPlans.length > 0) {
    selectedFinancingPlanId = state.financingPlans[0].id;
  }
}

function getInvClassMeta(cls) {
  return INV_ASSET_CLASSES.find(c => c.value === cls) || INV_ASSET_CLASSES[0];
}

function getInvDivTypeLabel(type) {
  const f = INV_DIV_TYPES.find(d => d.value === type);
  return f ? f.label : 'Provento';
}

// ==========================================
// INVESTIMENTOS (CARTEIRA ESTILO INVESTIDOR10)
// ==========================================

function switchInvTab(tab) {
  currentInvTab = tab;
  document.querySelectorAll('#inv-subtabs .seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.inv-subpanel').forEach(p => {
    p.style.display = p.id === `inv-panel-${tab}` ? 'block' : 'none';
  });
  renderInvestmentsView();
}

function setInvClassFilter(cls) {
  currentInvClassFilter = cls;
  renderInvestmentsView();
}

function computeLocalPortfolio() {
  const assets = appState.investments || [];
  const divs = appState.investmentDividends || [];
  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const cutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const cutoffYM = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}`;

  let totalInvested = 0;
  let totalCurrent = 0;

  const items = assets.map(a => {
    const invested = (Number(a.quantity) || 0) * (Number(a.averagePrice) || 0);
    const currentValue = (Number(a.quantity) || 0) * (Number(a.currentPrice) || 0);
    const profit = currentValue - invested;
    const profitPct = invested > 0 ? (profit / invested) * 100 : 0;
    let div12m = 0;
    divs.forEach(d => {
      if (d.assetId === a.id && d.date && d.date.substring(0, 7) >= cutoffYM) {
        div12m += Number(d.amount) || 0;
      }
    });
    totalInvested += invested;
    totalCurrent += currentValue;
    return {
      asset: a,
      invested,
      currentValue,
      profit,
      profitPct,
      div12m,
      yoc12m: invested > 0 ? (div12m / invested) * 100 : 0,
      weightPct: 0
    };
  });

  items.forEach(it => {
    it.weightPct = totalCurrent > 0 ? (it.currentValue / totalCurrent) * 100 : 0;
  });
  items.sort((a, b) => b.currentValue - a.currentValue);

  let divMonth = 0;
  let div12mTotal = 0;
  let divAll = 0;
  divs.forEach(d => {
    const amt = Number(d.amount) || 0;
    divAll += amt;
    const ym = d.date ? d.date.substring(0, 7) : '';
    if (ym === currentYM) divMonth += amt;
    if (ym >= cutoffYM) div12mTotal += amt;
  });

  const byClass = INV_ASSET_CLASSES.map(meta => {
    const list = items.filter(it => it.asset.assetClass === meta.value);
    const currentValue = list.reduce((s, it) => s + it.currentValue, 0);
    return {
      ...meta,
      count: list.length,
      currentValue,
      pct: totalCurrent > 0 ? (currentValue / totalCurrent) * 100 : 0
    };
  }).filter(c => c.count > 0).sort((a, b) => b.currentValue - a.currentValue);

  const totalProfit = totalCurrent - totalInvested;
  const totalProfitPct = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  return {
    totalInvested,
    totalCurrent,
    totalProfit,
    totalProfitPct,
    divMonth,
    div12mTotal,
    divAll,
    yoc: totalInvested > 0 ? (div12mTotal / totalInvested) * 100 : 0,
    byClass,
    items
  };
}

function renderInvestmentsView() {
  ensureExtraModulesState(appState);
  const sum = computeLocalPortfolio();

  const elCur = document.getElementById('inv-kpi-current');
  if (!elCur) return;

  elCur.textContent = formatCurrency(sum.totalCurrent);
  document.getElementById('inv-kpi-current-sub').textContent = `${sum.items.length} ativo(s) · ${sum.byClass.length} classe(s)`;
  document.getElementById('inv-kpi-invested').textContent = formatCurrency(sum.totalInvested);

  const profitEl = document.getElementById('inv-kpi-profit');
  profitEl.textContent = `${sum.totalProfit >= 0 ? '+' : ''}${formatCurrency(sum.totalProfit)}`;
  profitEl.className = `metric-value ${sum.totalProfit >= 0 ? 'val-income' : 'val-expense'}`;
  document.getElementById('inv-kpi-profit-sub').textContent = `${sum.totalProfit >= 0 ? '+' : ''}${sum.totalProfitPct.toFixed(2)}% rentabilidade`;

  document.getElementById('inv-kpi-div').textContent = formatCurrency(sum.div12mTotal);
  document.getElementById('inv-kpi-div-sub').textContent = `Mês: ${formatCurrency(sum.divMonth)} · YoC ${sum.yoc.toFixed(2)}%`;

  // Class filters
  const filterWrap = document.getElementById('inv-class-filters');
  if (filterWrap) {
    let fHtml = `<button type="button" class="btn btn-sm ${currentInvClassFilter === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="setInvClassFilter('all')">Todos (${sum.items.length})</button>`;
    sum.byClass.forEach(c => {
      fHtml += `<button type="button" class="btn btn-sm ${currentInvClassFilter === c.value ? 'btn-primary' : 'btn-outline'}" onclick="setInvClassFilter('${c.value}')">${c.shortLabel} (${c.count})</button>`;
    });
    filterWrap.innerHTML = fHtml;
  }

  // Allocation Legend & Doughnut
  const allocLegend = document.getElementById('inv-allocation-legend');
  if (allocLegend) {
    allocLegend.innerHTML = sum.byClass.length === 0
      ? '<p class="text-xs text-muted">Nenhum ativo cadastrado.</p>'
      : sum.byClass.map(c => `
        <div style="margin-bottom:8px;">
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:3px;">
            <span style="display:flex; align-items:center; gap:6px; font-weight:600;">
              <span style="width:10px; height:10px; border-radius:2px; background:${c.color}; display:inline-block;"></span>
              ${escapeHtml(c.shortLabel)}
            </span>
            <span class="tabular-nums">${formatCurrency(c.currentValue)} · <strong>${c.pct.toFixed(1)}%</strong></span>
          </div>
          <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${Math.min(100, c.pct)}%; background:${c.color};"></div></div>
        </div>
      `).join('');
  }
  drawLocalInvDoughnut(sum.byClass, sum.totalCurrent);
  drawLocalDivBarChart(appState.investmentDividends || []);

  // Assets Table
  const searchQ = (document.getElementById('inv-search-input')?.value || '').trim().toLowerCase();
  const filtered = sum.items.filter(it => {
    if (currentInvClassFilter !== 'all' && it.asset.assetClass !== currentInvClassFilter) return false;
    if (searchQ && !it.asset.ticker.toLowerCase().includes(searchQ) && !it.asset.name.toLowerCase().includes(searchQ) && !(it.asset.broker || '').toLowerCase().includes(searchQ)) return false;
    return true;
  });

  const tbody = document.getElementById('inv-assets-tbody');
  if (tbody) {
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" class="empty-state">Nenhum ativo encontrado. Clique em "+ Novo Ativo".</td></tr>';
    } else {
      tbody.innerHTML = filtered.map(it => {
        const meta = getInvClassMeta(it.asset.assetClass);
        const pos = it.profit >= 0;
        return `
          <tr>
            <td>
              <div style="font-weight:700;">${escapeHtml(it.asset.ticker)}${it.asset.rate ? ` <span class="text-xs text-muted">· ${escapeHtml(it.asset.rate)}</span>` : ''}</div>
              <div class="text-xs text-muted">${escapeHtml(it.asset.name)} · ${escapeHtml(meta.shortLabel)} · ${escapeHtml(it.asset.broker || '')}</div>
            </td>
            <td class="text-right tabular-nums">${Number.isInteger(it.asset.quantity) ? it.asset.quantity : Number(it.asset.quantity).toFixed(4)}</td>
            <td class="text-right tabular-nums">${formatCurrency(it.asset.averagePrice)}</td>
            <td class="text-right tabular-nums" style="font-weight:600;">${formatCurrency(it.asset.currentPrice)}</td>
            <td class="text-right tabular-nums" style="font-weight:700;">${formatCurrency(it.currentValue)}</td>
            <td class="text-right tabular-nums ${pos ? 'val-income' : 'val-expense'}">
              <div>${pos ? '+' : ''}${formatCurrency(it.profit)}</div>
              <div class="text-xs text-muted">${pos ? '+' : ''}${it.profitPct.toFixed(2)}%</div>
            </td>
            <td class="text-right tabular-nums">
              <div class="val-income">${formatCurrency(it.div12m)}</div>
              <div class="text-xs text-muted">YoC ${it.yoc12m.toFixed(1)}%</div>
            </td>
            <td class="text-right tabular-nums">${it.weightPct.toFixed(1)}%</td>
            <td class="text-right">
              <button type="button" class="btn btn-sm btn-outline" onclick="openInvOrderModal('${it.asset.id}', 'buy')" title="Aporte/Venda">±</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="openInvDividendModal('${it.asset.id}')" title="Provento">$</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="openInvAssetModal('${it.asset.id}')" title="Editar">✎</button>
              <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger);" onclick="deleteInvAsset('${it.asset.id}')" title="Excluir">✕</button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // Dividends Table
  const divTbody = document.getElementById('inv-dividends-tbody');
  if (divTbody) {
    const sorted = [...(appState.investmentDividends || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    divTbody.innerHTML = sorted.length === 0
      ? '<tr><td colspan="6" class="empty-state">Nenhum provento registrado.</td></tr>'
      : sorted.map(d => `
        <tr>
          <td class="tabular-nums">${formatDateBR(d.date)}</td>
          <td style="font-weight:700;">${escapeHtml(d.ticker)}</td>
          <td>${escapeHtml(getInvDivTypeLabel(d.type))}</td>
          <td class="text-xs text-muted">${escapeHtml(d.notes || '—')}</td>
          <td class="text-right tabular-nums val-income" style="font-weight:700;">+${formatCurrency(d.amount)}</td>
          <td class="text-right"><button type="button" class="btn btn-sm btn-outline" style="color:var(--danger);" onclick="deleteInvDividend('${d.id}')">Excluir</button></td>
        </tr>
      `).join('');
  }

  // Rebalance Table
  const rebTbody = document.getElementById('inv-rebalance-tbody');
  if (rebTbody) {
    const aporte = Math.max(0, parseMoney(document.getElementById('inv-rebalance-aporte')?.value || '1000'));
    const projTotal = sum.totalCurrent + aporte;
    const targetSum = sum.items.reduce((s, it) => s + (Number(it.asset.targetPct) || 0), 0);
    const sumEl = document.getElementById('inv-rebalance-target-sum');
    if (sumEl) sumEl.textContent = `${targetSum.toFixed(1)}% / 100%`;

    const rows = sum.items.map(it => {
      const targetPct = Number(it.asset.targetPct) || 0;
      const ideal = (projTotal * targetPct) / 100;
      const gap = ideal - it.currentValue;
      return { ...it, targetPct, gap };
    });
    const posGapSum = rows.reduce((s, r) => s + (r.gap > 0 ? r.gap : 0), 0);

    rebTbody.innerHTML = rows.map(r => {
      const sug = r.gap > 0 && posGapSum > 0
        ? (aporte > 0 ? (r.gap / posGapSum) * Math.min(aporte, posGapSum) : r.gap)
        : 0;
      const qty = r.asset.currentPrice > 0 ? sug / r.asset.currentPrice : 0;
      return `
        <tr>
          <td><strong>${escapeHtml(r.asset.ticker)}</strong> <span class="text-xs text-muted">· ${formatCurrency(r.asset.currentPrice)}</span></td>
          <td class="text-right tabular-nums">${formatCurrency(r.currentValue)}</td>
          <td class="text-right tabular-nums">${r.weightPct.toFixed(1)}%</td>
          <td class="text-right">
            <input type="number" step="0.5" min="0" max="100" value="${r.targetPct}" class="form-control" style="width:78px; display:inline-block; text-align:right; padding:4px 8px;" onchange="updateInvTargetPct('${r.asset.id}', this.value)">
          </td>
          <td class="text-right tabular-nums">${r.gap > 0 ? `Faltam ${formatCurrency(r.gap)}` : `Acima ${formatCurrency(Math.abs(r.gap))}`}</td>
          <td class="text-right tabular-nums val-income" style="font-weight:700;">${sug > 0.01 ? formatCurrency(sug) : 'Aguardar'}</td>
          <td class="text-right tabular-nums">${sug > 0.01 ? `${qty.toFixed(2)} un.` : '—'}</td>
        </tr>
      `;
    }).join('');
  }

  // Orders Table
  const ordTbody = document.getElementById('inv-orders-tbody');
  if (ordTbody) {
    const sortedOrd = [...(appState.investmentOrders || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    ordTbody.innerHTML = sortedOrd.length === 0
      ? '<tr><td colspan="7" class="empty-state">Nenhuma ordem registrada.</td></tr>'
      : sortedOrd.map(o => `
        <tr>
          <td class="tabular-nums">${formatDateBR(o.date)}</td>
          <td style="font-weight:700; color:${o.type === 'buy' ? 'var(--primary)' : '#d97706'};">${o.type === 'buy' ? 'Compra' : 'Venda'}</td>
          <td style="font-weight:700;">${escapeHtml(o.ticker)}</td>
          <td class="text-right tabular-nums">${o.quantity}</td>
          <td class="text-right tabular-nums">${formatCurrency(o.price)}</td>
          <td class="text-right tabular-nums" style="font-weight:700;">${formatCurrency(o.total)}</td>
          <td class="text-right"><button type="button" class="btn btn-sm btn-outline" style="color:var(--danger);" onclick="deleteInvOrder('${o.id}')">Excluir</button></td>
        </tr>
      `).join('');
  }
}

function drawLocalInvDoughnut(byClass, total) {
  const canvas = document.getElementById('chart-inv-allocation');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const isDark = currentTheme === 'dark';
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const r = Math.min(cx, cy) - 10;
  ctx.clearRect(0, 0, rect.width, rect.height);

  if (total <= 0 || byClass.length === 0) {
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sem ativos', cx, cy);
    return;
  }
  let start = -Math.PI / 2;
  byClass.forEach(c => {
    const slice = (c.currentValue / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + slice);
    ctx.arc(cx, cy, r * 0.62, start + slice, start, true);
    ctx.closePath();
    ctx.fillStyle = c.color;
    ctx.fill();
    start += slice;
  });
  ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatCurrency(total), cx, cy - 6);
  ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
  ctx.font = '10px sans-serif';
  ctx.fillText('Patrimônio', cx, cy + 10);
}

function drawLocalDivBarChart(dividends) {
  const canvas = document.getElementById('chart-inv-dividends');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({ key, label: MESES_PT[d.getMonth()], total: 0 });
  }
  dividends.forEach(div => {
    const ym = div.date ? div.date.substring(0, 7) : '';
    const slot = months.find(m => m.key === ym);
    if (slot) slot.total += Number(div.amount) || 0;
  });

  const isDark = currentTheme === 'dark';
  const w = rect.width;
  const h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const pL = 50, pR = 10, pT = 16, pB = 24;
  const cW = w - pL - pR;
  const cH = h - pT - pB;
  const maxV = Math.max(...months.map(m => m.total), 25);

  const slotW = cW / months.length;
  const barW = Math.min(24, Math.max(8, slotW - 8));
  months.forEach((m, idx) => {
    const cx = pL + idx * slotW + slotW / 2;
    const bh = (m.total / maxV) * cH;
    ctx.fillStyle = m.total > 0 ? '#10b981' : (isDark ? '#1e293b' : '#e2e8f0');
    ctx.fillRect(cx - barW / 2, pT + cH - bh, barW, Math.max(2, bh));
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, cx, h - 7);
  });
}

function openInvAssetModal(assetId) {
  editingInvAssetId = assetId || null;
  const existing = assetId ? (appState.investments || []).find(a => a.id === assetId) : null;
  document.getElementById('inv-asset-modal-title').textContent = existing ? `Editar Ativo — ${existing.ticker}` : 'Novo Ativo na Carteira';
  document.getElementById('inv-f-ticker').value = existing ? existing.ticker : '';
  document.getElementById('inv-f-name').value = existing ? existing.name : '';
  document.getElementById('inv-f-class').value = existing ? existing.assetClass : 'fii';
  document.getElementById('inv-f-sector').value = existing ? (existing.sector || '') : '';
  document.getElementById('inv-f-broker').value = existing ? (existing.broker || '') : 'Inter Invest';
  document.getElementById('inv-f-qty').value = existing ? existing.quantity : 1;
  document.getElementById('inv-f-avg').value = existing ? existing.averagePrice : '';
  document.getElementById('inv-f-cur').value = existing ? existing.currentPrice : '';
  document.getElementById('inv-f-target').value = existing ? (existing.targetPct || 0) : 10;
  document.getElementById('inv-f-rate').value = existing ? (existing.rate || '') : '';
  openModal('modal-inv-asset');
}

async function saveInvAssetForm(e) {
  e.preventDefault();
  ensureExtraModulesState(appState);
  const ticker = document.getElementById('inv-f-ticker').value.trim().toUpperCase();
  const qty = parseMoney(document.getElementById('inv-f-qty').value);
  const avg = parseMoney(document.getElementById('inv-f-avg').value);
  const curRaw = document.getElementById('inv-f-cur').value.trim();
  const cur = curRaw ? parseMoney(curRaw) : avg;
  if (!ticker) return showToast('Informe o ticker do ativo.');

  const payload = {
    id: editingInvAssetId || generateId(),
    ticker,
    name: document.getElementById('inv-f-name').value.trim() || ticker,
    assetClass: document.getElementById('inv-f-class').value,
    sector: document.getElementById('inv-f-sector').value.trim() || '',
    broker: document.getElementById('inv-f-broker').value.trim() || 'Corretora',
    quantity: Math.max(0, qty),
    averagePrice: Math.max(0, avg),
    currentPrice: Math.max(0, cur),
    targetPct: Math.max(0, Math.min(100, parseMoney(document.getElementById('inv-f-target').value))),
    rate: document.getElementById('inv-f-rate').value.trim() || undefined
  };

  if (editingInvAssetId) {
    appState.investments = appState.investments.map(a => a.id === payload.id ? payload : a);
  } else {
    appState.investments.push(payload);
  }
  await persistState();
  closeModal('modal-inv-asset');
  renderInvestmentsView();
  showToast('Ativo salvo na carteira.');
}

async function deleteInvAsset(id) {
  appState.investments = (appState.investments || []).filter(a => a.id !== id);
  appState.investmentOrders = (appState.investmentOrders || []).filter(o => o.assetId !== id);
  appState.investmentDividends = (appState.investmentDividends || []).filter(d => d.assetId !== id);
  await persistState();
  renderInvestmentsView();
  showToast('Ativo removido.');
}

async function updateInvTargetPct(assetId, val) {
  const num = Math.max(0, Math.min(100, parseMoney(val)));
  appState.investments = (appState.investments || []).map(a => a.id === assetId ? { ...a, targetPct: num } : a);
  await persistState();
  renderInvestmentsView();
}

function openInvOrderModal(assetId, type) {
  ensureExtraModulesState(appState);
  if (appState.investments.length === 0) return showToast('Cadastre um ativo primeiro.');
  const sel = document.getElementById('inv-ord-asset');
  sel.innerHTML = appState.investments.map(a => `<option value="${a.id}">${escapeHtml(a.ticker)} (Qtd: ${a.quantity})</option>`).join('');
  if (assetId) sel.value = assetId;
  const chosen = appState.investments.find(a => a.id === sel.value) || appState.investments[0];
  document.getElementById('inv-ord-type').value = type || 'buy';
  document.getElementById('inv-ord-date').value = getTodayISO();
  document.getElementById('inv-ord-qty').value = 1;
  document.getElementById('inv-ord-price').value = chosen ? chosen.currentPrice : '';
  document.getElementById('inv-ord-fees').value = 0;
  openModal('modal-inv-order');
}

async function saveInvOrderForm(e) {
  e.preventDefault();
  const assetId = document.getElementById('inv-ord-asset').value;
  const asset = appState.investments.find(a => a.id === assetId);
  if (!asset) return;
  const type = document.getElementById('inv-ord-type').value;
  const qty = parseMoney(document.getElementById('inv-ord-qty').value);
  const price = parseMoney(document.getElementById('inv-ord-price').value);
  const fees = parseMoney(document.getElementById('inv-ord-fees').value);
  if (qty <= 0 || price <= 0) return showToast('Informe quantidade e preço válidos.');
  if (type === 'sell' && qty > asset.quantity) return showToast('Quantidade de venda maior que a posição.');

  const total = Math.max(0, +(qty * price + (type === 'buy' ? fees : -fees)).toFixed(2));
  appState.investmentOrders.unshift({
    id: generateId(),
    assetId: asset.id,
    ticker: asset.ticker,
    type,
    date: document.getElementById('inv-ord-date').value || getTodayISO(),
    quantity: qty,
    price,
    fees,
    total
  });

  if (type === 'buy') {
    const oldCost = asset.quantity * asset.averagePrice;
    const nextQty = +(asset.quantity + qty).toFixed(6);
    asset.averagePrice = nextQty > 0 ? +((oldCost + qty * price + fees) / nextQty).toFixed(4) : price;
    asset.quantity = nextQty;
    asset.currentPrice = price;
  } else {
    asset.quantity = Math.max(0, +(asset.quantity - qty).toFixed(6));
    asset.currentPrice = price;
  }

  await persistState();
  closeModal('modal-inv-order');
  renderInvestmentsView();
  showToast('Operação registrada e preço médio atualizado.');
}

async function deleteInvOrder(id) {
  appState.investmentOrders = (appState.investmentOrders || []).filter(o => o.id !== id);
  await persistState();
  renderInvestmentsView();
  showToast('Ordem removida.');
}

function openInvDividendModal(assetId) {
  ensureExtraModulesState(appState);
  if (appState.investments.length === 0) return showToast('Cadastre um ativo primeiro.');
  const sel = document.getElementById('inv-div-asset');
  sel.innerHTML = appState.investments.map(a => `<option value="${a.id}">${escapeHtml(a.ticker)}</option>`).join('');
  if (assetId) sel.value = assetId;
  document.getElementById('inv-div-date').value = getTodayISO();
  document.getElementById('inv-div-amount').value = '';
  document.getElementById('inv-div-notes').value = '';
  openModal('modal-inv-dividend');
}

async function saveInvDividendForm(e) {
  e.preventDefault();
  const asset = appState.investments.find(a => a.id === document.getElementById('inv-div-asset').value);
  const amount = parseMoney(document.getElementById('inv-div-amount').value);
  if (!asset || amount <= 0) return showToast('Informe o ativo e um valor válido.');

  appState.investmentDividends.unshift({
    id: generateId(),
    assetId: asset.id,
    ticker: asset.ticker,
    type: document.getElementById('inv-div-type').value,
    date: document.getElementById('inv-div-date').value || getTodayISO(),
    amount,
    notes: document.getElementById('inv-div-notes').value.trim()
  });
  await persistState();
  closeModal('modal-inv-dividend');
  renderInvestmentsView();
  showToast('Provento registrado.');
}

async function deleteInvDividend(id) {
  appState.investmentDividends = (appState.investmentDividends || []).filter(d => d.id !== id);
  await persistState();
  renderInvestmentsView();
  showToast('Provento excluído.');
}

// ==========================================
// TABELA SAC, TABELA PRICE, JUROS COMPOSTOS & METAS
// ==========================================

function switchCalcTab(tab) {
  currentCalcTab = tab;
  document.querySelectorAll('#calc-subtabs .seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.calc-subpanel').forEach(p => {
    p.style.display = p.id === `calc-panel-${tab}` ? 'block' : 'none';
  });
  renderCalculatorsView();
}

function localResolveRates(rateValPct, period, conversion) {
  const val = Math.max(0, Number(rateValPct) || 0) / 100;
  if (val === 0) return { monthlyRate: 0, annualRate: 0 };
  if (period === 'monthly') {
    return {
      monthlyRate: val,
      annualRate: conversion === 'effective' ? Math.pow(1 + val, 12) - 1 : val * 12
    };
  }
  return {
    annualRate: val,
    monthlyRate: conversion === 'effective' ? Math.pow(1 + val, 1 / 12) - 1 : val / 12
  };
}

function localAddMonthsISO(startISO, monthsToAdd) {
  if (!startISO || !startISO.includes('-')) return '';
  const [y, m, d] = startISO.split('-').map(Number);
  const idx = m - 1 + monthsToAdd;
  const ty = y + Math.floor(idx / 12);
  const tm = ((idx % 12) + 12) % 12;
  const lastDay = new Date(ty, tm + 1, 0).getDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d || 1, lastDay)).padStart(2, '0')}`;
}

function localCalcPricePmt(bal, i, n) {
  if (n <= 0 || bal <= 0) return 0;
  if (i <= 0) return bal / n;
  const f = Math.pow(1 + i, n);
  return (bal * (i * f)) / (f - 1);
}

function computeLocalAmortization(plan, ignoreAnticipations) {
  const { monthlyRate, annualRate } = localResolveRates(plan.rateValue, plan.ratePeriod, plan.rateConversion);
  const principal = Math.max(0, Number(plan.principal) || 0);
  const n = Math.max(1, Math.min(480, parseInt(plan.installments, 10) || 1));
  const ants = ignoreAnticipations ? {} : (plan.anticipations || {});

  const rows = [{ parcela: 0, dueDate: '', amortizacao: 0, juros: 0, valorParcela: 0, antecipacao: 0, totalDesembolsado: 0, saldoDevedor: +principal.toFixed(2) }];
  let bal = principal;
  const fixedPrice = plan.system === 'price' ? localCalcPricePmt(principal, monthlyRate, n) : 0;
  const fixedSac = plan.system === 'sac' ? principal / n : 0;

  let totalAmort = 0, totalJuros = 0, totalParc = 0, totalAnt = 0, activeN = 0;

  for (let p = 1; p <= n; p++) {
    if (bal <= 0.005) break;
    const rem = n - p + 1;
    const juros = bal * monthlyRate;
    let amort = 0, vParc = 0;
    if (plan.system === 'sac') {
      amort = plan.anticipationMode === 'reduce_installment' ? bal / rem : Math.min(fixedSac, bal);
      if (p === n || amort >= bal - 0.005) amort = bal;
      vParc = amort + juros;
    } else {
      const target = plan.anticipationMode === 'reduce_installment' ? localCalcPricePmt(bal, monthlyRate, rem) : fixedPrice;
      amort = target - juros;
      if (p === n || amort >= bal - 0.005) {
        amort = bal;
        vParc = amort + juros;
      } else {
        vParc = target;
      }
    }
    const afterReg = Math.max(0, bal - amort);
    const ant = Math.min(Math.max(0, Number(ants[p]) || 0), afterReg);
    const nextBal = Math.max(0, afterReg - ant);
    totalAmort += amort; totalJuros += juros; totalParc += vParc; totalAnt += ant; activeN++;
    rows.push({
      parcela: p,
      dueDate: plan.startDate ? localAddMonthsISO(plan.startDate, p - 1) : '',
      amortizacao: +amort.toFixed(2),
      juros: +juros.toFixed(2),
      valorParcela: +vParc.toFixed(2),
      antecipacao: +ant.toFixed(2),
      totalDesembolsado: +(vParc + ant).toFixed(2),
      saldoDevedor: +nextBal.toFixed(2)
    });
    bal = nextBal;
  }

  return {
    monthlyRate,
    annualRate,
    rows,
    totalAmort: +totalAmort.toFixed(2),
    totalJuros: +totalJuros.toFixed(2),
    totalParc: +totalParc.toFixed(2),
    totalAnt: +totalAnt.toFixed(2),
    totalPago: +(totalParc + totalAnt).toFixed(2),
    activeN,
    firstInstallment: rows.length > 1 ? rows[1].valorParcela : 0,
    lastInstallment: rows.length > 1 ? rows[rows.length - 1].valorParcela : 0
  };
}

function getActiveFinancingPlan() {
  ensureExtraModulesState(appState);
  let p = appState.financingPlans.find(x => x.id === selectedFinancingPlanId);
  if (!p && appState.financingPlans.length > 0) {
    p = appState.financingPlans[0];
    selectedFinancingPlanId = p.id;
  }
  return p || null;
}

async function selectFinancingPlan(id) {
  selectedFinancingPlanId = id;
  renderFinancingSection();
}

async function createFinancingPlan(system) {
  ensureExtraModulesState(appState);
  const plan = {
    id: generateId(),
    name: system === 'sac' ? 'Novo Contrato SAC' : 'Novo Contrato Price',
    system,
    principal: 30000,
    rateValue: system === 'sac' ? 10 : 1.2,
    ratePeriod: system === 'sac' ? 'annual' : 'monthly',
    rateConversion: 'nominal',
    installments: 48,
    startDate: getTodayISO(),
    anticipationMode: system === 'sac' ? 'reduce_installment' : 'reduce_term',
    anticipations: {},
    paidInstallments: []
  };
  appState.financingPlans.push(plan);
  selectedFinancingPlanId = plan.id;
  await persistState();
  renderFinancingSection();
  showToast(`${plan.name} criado.`);
}

async function deleteActiveFinancingPlan() {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  appState.financingPlans = appState.financingPlans.filter(p => p.id !== plan.id);
  selectedFinancingPlanId = appState.financingPlans[0]?.id || '';
  await persistState();
  renderFinancingSection();
  showToast('Simulação removida.');
}

async function updateFinancingParamFromUI() {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  plan.name = document.getElementById('fin-name').value || 'Financiamento';
  plan.system = document.getElementById('fin-system').value;
  plan.principal = Math.max(0, parseMoney(document.getElementById('fin-principal').value));
  plan.rateValue = Math.max(0, parseMoney(document.getElementById('fin-rate').value));
  plan.ratePeriod = document.getElementById('fin-rate-period').value;
  plan.rateConversion = document.getElementById('fin-rate-conv').value;
  plan.installments = Math.max(1, Math.min(480, parseInt(document.getElementById('fin-installments').value, 10) || 1));
  plan.anticipationMode = document.getElementById('fin-ant-mode').value;
  plan.startDate = document.getElementById('fin-start-date').value;
  await persistState();
  renderFinancingTableAndSummary(plan);
}

async function setLocalRowAnticipation(parcela, rawVal) {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  if (!plan.anticipations) plan.anticipations = {};
  const val = parseMoney(rawVal);
  if (val > 0) plan.anticipations[parcela] = val;
  else delete plan.anticipations[parcela];
  await persistState();
  renderFinancingTableAndSummary(plan);
}

async function toggleLocalRowPaid(parcela) {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  if (!Array.isArray(plan.paidInstallments)) plan.paidInstallments = [];
  const idx = plan.paidInstallments.indexOf(parcela);
  if (idx >= 0) plan.paidInstallments.splice(idx, 1);
  else plan.paidInstallments.push(parcela);
  await persistState();
  renderFinancingTableAndSummary(plan);
}

async function applyLocalBulkAnticipation() {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  const val = Math.max(0, parseMoney(document.getElementById('fin-bulk-val').value));
  const from = Math.max(1, parseInt(document.getElementById('fin-bulk-from').value, 10) || 1);
  const to = Math.min(plan.installments, parseInt(document.getElementById('fin-bulk-to').value, 10) || plan.installments);
  if (!plan.anticipations) plan.anticipations = {};
  for (let p = from; p <= to; p++) {
    if (val > 0) plan.anticipations[p] = val;
    else delete plan.anticipations[p];
  }
  await persistState();
  renderFinancingTableAndSummary(plan);
  showToast('Antecipações aplicadas.');
}

async function clearLocalAnticipations() {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  plan.anticipations = {};
  await persistState();
  renderFinancingTableAndSummary(plan);
  showToast('Antecipações limpas.');
}

function exportLocalFinancingCSV() {
  const plan = getActiveFinancingPlan();
  if (!plan) return;
  const sched = computeLocalAmortization(plan, false);
  let csv = '\uFEFFParcela;Vencimento;Amortizacao;Juros;Valor Parcela;Antecipacao;Total Desembolsado;Saldo Devedor\n';
  sched.rows.forEach(r => {
    csv += [
      r.parcela,
      r.dueDate ? formatDateBR(r.dueDate) : '-',
      r.amortizacao.toFixed(2).replace('.', ','),
      r.juros.toFixed(2).replace('.', ','),
      r.valorParcela.toFixed(2).replace('.', ','),
      r.antecipacao.toFixed(2).replace('.', ','),
      r.totalDesembolsado.toFixed(2).replace('.', ','),
      r.saldoDevedor.toFixed(2).replace('.', ',')
    ].join(';') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tabela-${plan.system}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('Tabela exportada em CSV.');
}

function renderFinancingSection() {
  ensureExtraModulesState(appState);
  const strip = document.getElementById('fin-plans-strip');
  if (!strip) return;
  const plan = getActiveFinancingPlan();

  strip.innerHTML = appState.financingPlans.map(p => `
    <button type="button" class="btn btn-sm ${plan && p.id === plan.id ? 'btn-primary' : 'btn-outline'}" onclick="selectFinancingPlan('${p.id}')">
      ${escapeHtml(p.name)} · ${p.system.toUpperCase()} (${p.installments}x)
    </button>
  `).join('');

  if (!plan) {
    document.getElementById('fin-tbody').innerHTML = '<tr><td colspan="9" class="empty-state">Crie uma tabela SAC ou Price acima.</td></tr>';
    return;
  }

  document.getElementById('fin-name').value = plan.name;
  document.getElementById('fin-system').value = plan.system;
  document.getElementById('fin-principal').value = plan.principal;
  document.getElementById('fin-rate').value = plan.rateValue;
  document.getElementById('fin-rate-period').value = plan.ratePeriod;
  document.getElementById('fin-rate-conv').value = plan.rateConversion;
  document.getElementById('fin-installments').value = plan.installments;
  document.getElementById('fin-ant-mode').value = plan.anticipationMode;
  document.getElementById('fin-start-date').value = plan.startDate || '';

  renderFinancingTableAndSummary(plan);
}

function renderFinancingTableAndSummary(plan) {
  const sched = computeLocalAmortization(plan, false);
  const base = computeLocalAmortization(plan, true);
  const sacCmp = computeLocalAmortization({ ...plan, system: 'sac' }, true);
  const priceCmp = computeLocalAmortization({ ...plan, system: 'price' }, true);

  const savedInterest = Math.max(0, +(base.totalJuros - sched.totalJuros).toFixed(2));
  const cutParcels = Math.max(0, base.activeN - sched.activeN);

  document.getElementById('fin-rate-summary').textContent =
    `Taxa anual: ${(sched.annualRate * 100).toFixed(4)}% a.a. · Taxa mensal: ${(sched.monthlyRate * 100).toFixed(5)}% a.m. · Parcelas ativas: ${sched.activeN}/${plan.installments}`;

  document.getElementById('fin-kpi-parc').textContent = `${formatCurrency(sched.firstInstallment)} → ${formatCurrency(sched.lastInstallment)}`;
  document.getElementById('fin-kpi-juros').textContent = formatCurrency(sched.totalJuros);
  document.getElementById('fin-kpi-total').textContent = formatCurrency(sched.totalPago);
  document.getElementById('fin-kpi-saved').textContent = formatCurrency(savedInterest);
  document.getElementById('fin-kpi-saved-sub').textContent = cutParcels > 0 ? `${cutParcels} parcela(s) eliminada(s)` : 'Parcelas futuras reduzidas';

  document.getElementById('fin-cmp-bar').innerHTML =
    `<strong>Comparativo SAC × Price (sem antecipação):</strong> SAC 1ª ${formatCurrency(sacCmp.firstInstallment)} (Juros ${formatCurrency(sacCmp.totalJuros)}) · Price fixa ${formatCurrency(priceCmp.firstInstallment)} (Juros ${formatCurrency(priceCmp.totalJuros)}) · <span class="val-income">Economia SAC: ${formatCurrency(Math.abs(priceCmp.totalJuros - sacCmp.totalJuros))}</span>`;

  const paidSet = new Set(plan.paidInstallments || []);
  document.getElementById('fin-tbody').innerHTML = sched.rows.map(r => {
    const isPaid = paidSet.has(r.parcela);
    const antDraft = plan.anticipations && plan.anticipations[r.parcela] !== undefined ? plan.anticipations[r.parcela] : '';
    return `
      <tr style="${isPaid ? 'background:rgba(16,185,129,0.08);' : ''}">
        <td style="text-align:center;">
          ${r.parcela > 0 ? `<input type="checkbox" ${isPaid ? 'checked' : ''} onchange="toggleLocalRowPaid(${r.parcela})">` : ''}
        </td>
        <td style="text-align:center; font-weight:700;" class="tabular-nums">${r.parcela}</td>
        <td class="tabular-nums">${r.dueDate ? formatDateBR(r.dueDate) : '—'}</td>
        <td class="text-right tabular-nums">${formatCurrency(r.amortizacao)}</td>
        <td class="text-right tabular-nums val-expense">${formatCurrency(r.juros)}</td>
        <td class="text-right tabular-nums" style="font-weight:700;">${formatCurrency(r.valorParcela)}</td>
        <td class="text-right">
          ${r.parcela > 0 ? `<input type="number" step="0.01" min="0" value="${antDraft}" placeholder="0,00" class="form-control" style="width:104px; display:inline-block; text-align:right; padding:4px 8px;" onchange="setLocalRowAnticipation(${r.parcela}, this.value)">` : '—'}
        </td>
        <td class="text-right tabular-nums" style="color:var(--primary); font-weight:600;">${r.parcela > 0 ? formatCurrency(r.totalDesembolsado) : '—'}</td>
        <td class="text-right tabular-nums" style="font-weight:700;">${formatCurrency(r.saldoDevedor)}</td>
      </tr>
    `;
  }).join('');
}

// ==========================================
// JUROS COMPOSTOS & RESERVA/METAS
// ==========================================

function renderLocalCompound() {
  const initial = Math.max(0, parseMoney(document.getElementById('ci-initial')?.value || '5000'));
  const monthly = Math.max(0, parseMoney(document.getElementById('ci-monthly')?.value || '600'));
  const rate = Math.max(0, parseMoney(document.getElementById('ci-rate')?.value || '12'));
  const period = document.getElementById('ci-period')?.value || 'annual';
  const years = Math.max(1, Math.min(50, parseInt(document.getElementById('ci-years')?.value, 10) || 10));
  const { monthlyRate } = localResolveRates(rate, period, 'effective');

  let bal = initial;
  let inv = initial;
  const rows = [];
  for (let m = 1; m <= years * 12; m++) {
    bal = bal * (1 + monthlyRate) + monthly;
    inv += monthly;
    if (m % 12 === 0) {
      rows.push({
        year: m / 12,
        invested: +inv.toFixed(2),
        interest: +Math.max(0, bal - inv).toFixed(2),
        total: +bal.toFixed(2),
        passive: +(bal * 0.008).toFixed(2)
      });
    }
  }
  const last = rows[rows.length - 1] || { total: initial, invested: initial, interest: 0, passive: 0 };
  document.getElementById('ci-kpi-final').textContent = formatCurrency(last.total);
  document.getElementById('ci-kpi-invested').textContent = formatCurrency(last.invested);
  document.getElementById('ci-kpi-interest').textContent = `+${formatCurrency(last.interest)}`;
  document.getElementById('ci-kpi-passive').textContent = `${formatCurrency(last.passive)}/mês`;

  document.getElementById('ci-tbody').innerHTML = rows.map(r => `
    <tr>
      <td style="font-weight:600;">Ano ${r.year}</td>
      <td class="text-right tabular-nums">${formatCurrency(r.invested)}</td>
      <td class="text-right tabular-nums val-income">+${formatCurrency(r.interest)}</td>
      <td class="text-right tabular-nums" style="font-weight:700;">${formatCurrency(r.total)}</td>
      <td class="text-right tabular-nums val-income">${formatCurrency(r.passive)}/mês</td>
    </tr>
  `).join('');
}

function renderLocalGoals() {
  ensureExtraModulesState(appState);
  const monthlyCost = Math.max(0, parseMoney(document.getElementById('res-monthly-cost')?.value || '2500'));
  const monthsTarget = parseInt(document.getElementById('res-months-target')?.value, 10) || 6;
  const target = monthlyCost * monthsTarget;

  const cashAccs = (appState.accounts || []).filter(a => !isCardAccount(a)).reduce((s, a) => s + Math.max(0, calculateAccountCurrentBalance(a)), 0);
  const liquidInv = (appState.investments || []).filter(i => i.assetClass === 'reserva' || i.assetClass === 'renda_fixa').reduce((s, i) => s + i.quantity * i.currentPrice, 0);
  const avail = cashAccs + liquidInv;
  const pct = target > 0 ? Math.min(100, (avail / target) * 100) : 0;

  document.getElementById('res-ideal-val').textContent = formatCurrency(target);
  document.getElementById('res-avail-val').textContent = `${formatCurrency(avail)} (${pct.toFixed(1)}%)`;
  document.getElementById('res-bar-fill').style.width = `${pct}%`;

  const container = document.getElementById('local-goals-list');
  if (!container) return;
  container.innerHTML = appState.financialGoals.length === 0
    ? '<p class="empty-state">Nenhuma meta criada. Clique em "+ Nova Meta".</p>'
    : appState.financialGoals.map(g => {
      const gp = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
      return `
        <div class="card" style="padding:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <strong>${escapeHtml(g.name)}</strong>
              <div class="text-xs text-muted">${escapeHtml(g.category || 'Meta')} · Aporte ${formatCurrency(g.monthlyContribution)}/mês</div>
            </div>
            <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger);" onclick="deleteLocalGoal('${g.id}')">Excluir</button>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.86rem; margin-bottom:6px;" class="tabular-nums">
            <strong>${formatCurrency(g.currentAmount)}</strong>
            <span class="text-muted">de ${formatCurrency(g.targetAmount)} (${gp.toFixed(1)}%)</span>
          </div>
          <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${gp}%; background:${g.color || '#2563eb'};"></div></div>
          <div style="display:flex; gap:8px; margin-top:10px; justify-content:flex-end;">
            <input type="text" id="goal-add-${g.id}" class="form-control" placeholder="+ R$ aporte" style="width:110px; padding:4px 8px; text-align:right;">
            <button type="button" class="btn btn-sm btn-success" onclick="depositLocalGoal('${g.id}')">Aportar</button>
          </div>
        </div>
      `;
    }).join('');
}

async function saveLocalGoalForm(e) {
  e.preventDefault();
  ensureExtraModulesState(appState);
  const name = document.getElementById('goal-f-name').value.trim();
  const target = parseMoney(document.getElementById('goal-f-target').value);
  if (!name || target <= 0) return showToast('Informe o nome e o valor alvo.');
  appState.financialGoals.push({
    id: generateId(),
    name,
    category: document.getElementById('goal-f-cat').value.trim() || 'Objetivo',
    targetAmount: target,
    currentAmount: Math.max(0, parseMoney(document.getElementById('goal-f-cur').value)),
    monthlyContribution: Math.max(0, parseMoney(document.getElementById('goal-f-monthly').value)),
    color: '#2563eb'
  });
  await persistState();
  closeModal('modal-goal');
  renderLocalGoals();
  showToast('Meta criada.');
}

async function depositLocalGoal(id) {
  const input = document.getElementById(`goal-add-${id}`);
  const add = parseMoney(input ? input.value : '0');
  if (add <= 0) return;
  const g = appState.financialGoals.find(x => x.id === id);
  if (!g) return;
  g.currentAmount = +(g.currentAmount + add).toFixed(2);
  await persistState();
  renderLocalGoals();
  showToast('Aporte somado à meta.');
}

async function deleteLocalGoal(id) {
  appState.financialGoals = (appState.financialGoals || []).filter(g => g.id !== id);
  await persistState();
  renderLocalGoals();
  showToast('Meta excluída.');
}

function renderCalculatorsView() {
  ensureExtraModulesState(appState);
  if (currentCalcTab === 'financing') renderFinancingSection();
  else if (currentCalcTab === 'compound') renderLocalCompound();
  else if (currentCalcTab === 'goals') renderLocalGoals();
}
