/**
 * Controle Financeiro Avançado Local - Versão 100% Autônoma e Offline
 * Banco de Dados: Servidor Local JSON (quando iniciado via Node.js) + IndexedDB + LocalStorage
 */

const DB_NAME = 'ControleFinanceiroAvancadoDB';
const DB_VERSION = 2;
const STORE_NAME = 'finance_store';
const LS_BACKUP_KEY = 'controle_financeiro_avancado_v3';
const LS_THEME_KEY = 'controle_financeiro_theme';

let appState = null;
let serverOnline = false;
let currentTheme = 'light';

const COMMON_BANKS = [
  { name: 'Itaú', color: '#ec7000' },
  { name: 'Nubank', color: '#820ad1' },
  { name: 'Inter', color: '#ff7a00' },
  { name: 'Will', color: '#eab308' },
  { name: 'BrasilCard', color: '#1e3a8a' },
  { name: 'PicPay', color: '#11c76f' },
  { name: 'Shopee', color: '#ee4d2d' },
  { name: 'InfinitePay', color: '#00d18f' },
  { name: 'Atacadão', color: '#e31b23' },
  { name: 'Caixa Econômica', color: '#005ca9' },
  { name: 'Bradesco', color: '#cc092f' },
  { name: 'Santander', color: '#ea1d2c' },
  { name: 'Banco do Brasil', color: '#003399' },
  { name: 'C6 Bank', color: '#18181b' },
  { name: 'Mercado Pago', color: '#009ee3' },
  { name: 'Outro', color: '#4f46e5' }
];

const MESES_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const PAYMENT_METHODS = [
  { value: 'pix', label: 'PIX' },
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'debit_card', label: 'Cartão de Débito' },
  { value: 'bank_transfer', label: 'Transferência (TED/DOC)' },
  { value: 'boleto', label: 'Boleto Bancário' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'auto_debit', label: 'Débito Automático' },
  { value: 'other', label: 'Outro' }
];

function getDefaultPaymentMethod(acc) {
  if (!acc) return 'pix';
  if (acc.type === 'credit' || acc.type === 'shopee') return 'credit_card';
  if (acc.type === 'cash') return 'cash';
  return 'pix';
}

function getPaymentMethodLabel(method, fallbackAcc) {
  const effective = method || getDefaultPaymentMethod(fallbackAcc);
  const found = PAYMENT_METHODS.find(m => m.value === effective);
  return found ? found.label : 'PIX';
}

function generateId() {
  return 'id_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
}

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDefaultState() {
  const accItauSal = generateId();
  const accCaixa = generateId();
  const accCarteira = generateId();
  const cardInter = generateId();
  const cardWill = generateId();
  const cardItau = generateId();
  const cardBrasil = generateId();
  const cardPicPay = generateId();
  const cardNu = generateId();
  const cardShopee = generateId();
  const cardInfinite = generateId();
  const cardAtacadao = generateId();

  const catSalario = generateId();
  const catMoradia = generateId();
  const catAlim = generateId();
  const catCompras = generateId();
  const catEmprestimo = generateId();
  const catAssinatura = generateId();

  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const nextD = new Date(y, today.getMonth() + 1, 1);
  const ny = nextD.getFullYear();
  const nm = String(nextD.getMonth() + 1).padStart(2, '0');

  return {
    theme: 'light',
    accounts: [
      { id: accItauSal, name: 'ITAU Salário', bank: 'Itaú', type: 'checking', color: '#ec7000', balance: 2500 },
      { id: accCaixa, name: 'CAIXA Conta', bank: 'Caixa Econômica', type: 'checking', color: '#005ca9', balance: 350 },
      { id: accCarteira, name: 'Carteira / Dinheiro', bank: 'Outro', type: 'cash', color: '#10b981', balance: 150 },
      { id: cardInter, name: 'INTER', bank: 'Inter', type: 'credit', color: '#ff7a00', creditLimit: 400, closingDay: 3, dueDay: 10 },
      { id: cardWill, name: 'WILL', bank: 'Will', type: 'credit', color: '#eab308', creditLimit: 970, closingDay: 8, dueDay: 15 },
      { id: cardItau, name: 'ITAU Cartão', bank: 'Itaú', type: 'credit', color: '#ec7000', creditLimit: 1000, closingDay: 8, dueDay: 15 },
      { id: cardBrasil, name: 'BRASILCARD', bank: 'BrasilCard', type: 'credit', color: '#1e3a8a', creditLimit: 800, closingDay: 3, dueDay: 10 },
      { id: cardPicPay, name: 'PIC PAY', bank: 'PicPay', type: 'credit', color: '#11c76f', creditLimit: 600, closingDay: 3, dueDay: 10 },
      { id: cardNu, name: 'NU', bank: 'Nubank', type: 'credit', color: '#820ad1', creditLimit: 200, closingDay: 8, dueDay: 15 },
      { id: cardShopee, name: 'SHOPEE', bank: 'Shopee', type: 'shopee', color: '#ee4d2d', creditLimit: 2244, closingDay: 8, dueDay: 15 },
      { id: cardInfinite, name: 'INFINITEPAY', bank: 'InfinitePay', type: 'credit', color: '#00d18f', creditLimit: 420, closingDay: 8, dueDay: 15 },
      { id: cardAtacadao, name: 'ATACADÃO', bank: 'Atacadão', type: 'credit', color: '#e31b23', creditLimit: 300, closingDay: 6, dueDay: 13 }
    ],
    categories: [
      { id: catSalario, name: 'Salário', color: '#10b981', type: 'income' },
      { id: generateId(), name: 'Freelance / Extras', color: '#3b82f6', type: 'income' },
      { id: generateId(), name: 'Rendimentos', color: '#8b5cf6', type: 'income' },
      { id: generateId(), name: 'Empréstimos Recebidos', color: '#0ea5e9', type: 'income' },
      { id: catMoradia, name: 'Moradia & Contas Fixas', color: '#ef4444', type: 'expense' },
      { id: catAlim, name: 'Alimentação & Mercado', color: '#f97316', type: 'expense' },
      { id: generateId(), name: 'Transporte & Combustível', color: '#f59e0b', type: 'expense' },
      { id: generateId(), name: 'Saúde & Farmácia', color: '#ec4899', type: 'expense' },
      { id: catAssinatura, name: 'Assinaturas & Internet', color: '#6366f1', type: 'expense' },
      { id: catCompras, name: 'Compras & Parcelamentos', color: '#14b8a6', type: 'expense' },
      { id: catEmprestimo, name: 'Empréstimos & Acordos', color: '#dc2626', type: 'expense' }
    ],
    transactions: [
      {
        id: generateId(),
        type: 'income',
        description: 'Salário Mensal',
        amount: 3800,
        discount: 0,
        fine: 0,
        interest: 0,
        addition: 0,
        date: `${y}-${m}-05`,
        accountId: accItauSal,
        categoryId: catSalario,
        isPaid: true,
        paidDate: `${y}-${m}-05`,
        paidAmount: 3800,
        paidAccountId: accItauSal,
        paymentMethod: 'bank_transfer',
        notes: 'Salário principal'
      },
      {
        id: generateId(),
        type: 'expense',
        description: 'Compras do Mês Atacadão',
        amount: 279.99,
        discount: 0,
        fine: 0,
        interest: 0,
        addition: 0,
        date: `${y}-${m}-13`,
        accountId: cardAtacadao,
        categoryId: catAlim,
        paymentMethod: 'credit_card',
        isPaid: true,
        paidDate: `${y}-${m}-10`,
        paidAmount: 279.99,
        paidAccountId: accItauSal,
        notes: 'Pago 3 dias antes do vencimento via Itaú'
      },
      {
        id: generateId(),
        type: 'expense',
        description: 'Internet Fibra Residencial',
        amount: 94.57,
        discount: 5.00,
        fine: 0,
        interest: 0,
        addition: 0,
        date: `${y}-${m}-20`,
        accountId: accItauSal,
        categoryId: catAssinatura,
        paymentMethod: 'pix',
        isPaid: false,
        notes: 'Desconto pontualidade'
      },
      {
        id: generateId(),
        type: 'expense',
        description: 'Empréstimo Shopee',
        amount: 278.42,
        discount: 0,
        fine: 0,
        interest: 0,
        addition: 0,
        date: `${ny}-${nm}-15`,
        accountId: cardShopee,
        categoryId: catEmprestimo,
        paymentMethod: 'pix',
        isLoan: true,
        isPaid: false,
        installmentId: 'demo-inst-1',
        installmentNumber: 1,
        installmentTotal: 3
      },
      {
        id: generateId(),
        type: 'expense',
        description: 'Plataforma Sublima Play',
        amount: 59.03,
        discount: 0,
        fine: 0,
        interest: 0,
        addition: 0,
        date: `${ny}-${nm}-10`,
        accountId: cardBrasil,
        categoryId: catAssinatura,
        isPaid: false,
        installmentId: 'demo-inst-2',
        installmentNumber: 1,
        installmentTotal: 6
      }
    ]
  };
}

// ==========================================
// 2. PERSISTÊNCIA HÍBRIDA (NODE JSON + INDEXEDDB + LOCALSTORAGE)
// ==========================================

function initIndexedDB() {
  return new Promise((resolve) => {
    if (!window.indexedDB) return resolve(null);
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => resolve(null);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
  });
}

async function detectLocalServer() {
  if (window.location.protocol === 'file:') return false;
  try {
    const res = await fetch('/api/status', { cache: 'no-store' });
    if (res.ok) {
      serverOnline = true;
      return true;
    }
  } catch (e) {}
  return false;
}

async function persistState() {
  if (!appState) return;
  appState.theme = currentTheme;

  try {
    localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(appState));
  } catch (e) {}

  try {
    const db = await initIndexedDB();
    if (db) {
      const tx = db.transaction([STORE_NAME], 'readwrite');
      tx.objectStore(STORE_NAME).put(appState, 'current_state');
    }
  } catch (e) {}

  if (serverOnline) {
    try {
      await fetch('/api/dados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appState)
      });
    } catch (e) {}
  }

  updateStorageBadge();
}

async function loadSavedState() {
  await detectLocalServer();

  if (serverOnline) {
    try {
      const res = await fetch('/api/dados', { cache: 'no-store' });
      const json = await res.json();
      if (json && json.data && Array.isArray(json.data.accounts) && json.data.accounts.length > 0) {
        return json.data;
      }
    } catch (e) {}
  }

  try {
    const db = await initIndexedDB();
    if (db) {
      const dbData = await new Promise((resolve) => {
        const tx = db.transaction([STORE_NAME], 'readonly');
        const req = tx.objectStore(STORE_NAME).get('current_state');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
      if (dbData && Array.isArray(dbData.accounts) && dbData.accounts.length > 0) {
        return dbData;
      }
    }
  } catch (e) {}

  try {
    const lsData = localStorage.getItem(LS_BACKUP_KEY);
    if (lsData) {
      const parsed = JSON.parse(lsData);
      if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
        return parsed;
      }
    }
  } catch (e) {}

  const fresh = getDefaultState();
  if (serverOnline) {
    try {
      await fetch('/api/dados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fresh)
      });
    } catch (e) {}
  }
  return fresh;
}

function updateStorageBadge() {
  const badge = document.getElementById('db-save-badge');
  const dbStatus = document.getElementById('db-mode-status');
  const txt = serverOnline ? 'Servidor Local (banco_de_dados.json)' : 'Base Local (Navegador Offline)';
  if (badge) badge.textContent = txt;
  if (dbStatus) dbStatus.textContent = txt;
}

// ==========================================
// 3. TEMA LIGHT / DARK & UTILITÁRIOS
// ==========================================

function applyTheme(theme) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  try {
    localStorage.setItem(LS_THEME_KEY, currentTheme);
  } catch (e) {}
  const lbl = document.getElementById('theme-toggle-label');
  if (lbl) {
    lbl.textContent = currentTheme === 'dark' ? 'Tema Claro' : 'Tema Escuro';
  }
}

function toggleTheme() {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  if (appState) persistState();
  renderCurrentView();
}

function parseMoney(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  let s = String(val).trim().replace(/[R$\s]/g, '');
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function formatCurrency(num) {
  const val = typeof num === 'number' ? num : (parseFloat(num) || 0);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
}

function formatDateBR(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateStr;
}

function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const idx = parseInt(m, 10) - 1;
  return `${MESES_PT[idx] || m}/${y.slice(2)}`;
}

function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getTxFinalAmount(t) {
  const base = Number(t.amount) || 0;
  const fine = Number(t.fine) || 0;
  const interest = Number(t.interest) || 0;
  const addition = Number(t.addition) || 0;
  const discount = Number(t.discount) || 0;
  return Math.max(0, +(base + fine + interest + addition - discount).toFixed(2));
}

function getTxEffectivePaidAmount(t) {
  if (t.isPaid && t.paidAmount !== undefined && t.paidAmount !== null) {
    return Number(t.paidAmount) || 0;
  }
  return getTxFinalAmount(t);
}

function getPunctualityInfo(dueStr, paidStr) {
  if (!dueStr || !paidStr) return null;
  const d1 = new Date(dueStr + 'T12:00:00');
  const d2 = new Date(paidStr + 'T12:00:00');
  const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text: `${Math.abs(diffDays)}d antes`, cls: 'status-paid' };
  if (diffDays === 0) return { text: 'No prazo', cls: 'status-paid' };
  return { text: `${diffDays}d atraso`, cls: 'status-overdue' };
}

function isCardAccount(acc) {
  return acc && (acc.type === 'credit' || acc.type === 'shopee');
}

function getAccountDisplayName(acc) {
  if (!acc) return 'Não informada';
  const typeMap = {
    checking: 'Conta Corrente',
    savings: 'Poupança',
    cash: 'Carteira',
    credit: 'Cartão',
    shopee: 'Limite App'
  };
  return `${acc.name} (${typeMap[acc.type] || 'Conta'})`;
}

function buildGroupedAccountOptions(selectedId, showBalance = false) {
  const cards = appState.accounts.filter(isCardAccount);
  const banks = appState.accounts.filter(a => !isCardAccount(a));

  const fmtOpt = (a) => {
    const label = showBalance && !isCardAccount(a)
      ? `${a.name} (Saldo: ${formatCurrency(calculateAccountCurrentBalance(a))})`
      : getAccountDisplayName(a);
    return `<option value="${a.id}" ${selectedId === a.id ? 'selected' : ''}>${escapeHtml(label)}</option>`;
  };

  let html = '';
  if (cards.length > 0) {
    html += `<optgroup label="Cartões de Crédito & Limites">${cards.map(fmtOpt).join('')}</optgroup>`;
  }
  if (banks.length > 0) {
    html += `<optgroup label="Contas Bancárias & Carteira">${banks.map(fmtOpt).join('')}</optgroup>`;
  }
  return html;
}

function addMonthsClampedISO(dateStr, monthsToAdd) {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [ys, ms, ds] = dateStr.split('-');
  const baseYear = parseInt(ys, 10);
  const baseMonth = parseInt(ms, 10) - 1;
  const baseDay = parseInt(ds, 10);
  const totalMonths = baseYear * 12 + baseMonth + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(Math.max(1, baseDay), maxDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function getCardInvoiceDueDate(purchaseDateStr, closingDay = 10, dueDay = 15) {
  if (!purchaseDateStr || !purchaseDateStr.includes('-')) return purchaseDateStr;
  const [yearStr, monthStr, dayStr] = purchaseDateStr.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const safeClosing = Math.min(31, Math.max(1, Number(closingDay) || 10));
  const safeDue = Math.min(31, Math.max(1, Number(dueDay) || 15));

  if (day >= safeClosing) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  let dueMonth = month;
  let dueYear = year;
  if (safeDue <= safeClosing) {
    dueMonth += 1;
    if (dueMonth > 11) {
      dueMonth = 0;
      dueYear += 1;
    }
  }

  const maxDay = new Date(dueYear, dueMonth + 1, 0).getDate();
  const finalDueDay = Math.min(safeDue, maxDay);
  return `${dueYear}-${String(dueMonth + 1).padStart(2, '0')}-${String(finalDueDay).padStart(2, '0')}`;
}

function getTransactionEffectiveMonth(t, _acc) {
  if (t.date && t.date.length >= 7) {
    return t.date.substring(0, 7);
  }
  return getTodayISO().substring(0, 7);
}

function isCardFeeTransaction(t) {
  return Boolean(t && (t.isCardFee || (t.description || '').toLowerCase().includes('anuidade')));
}

function getCardMonthlyFeeMode(acc) {
  if (!acc || !isCardAccount(acc)) return 'none';
  const fee = Number(acc.monthlyFee) || 0;
  if (fee <= 0) return 'none';
  if (acc.monthlyFeeMode === 'none') return 'none';
  return acc.monthlyFeeMode || 'on_usage';
}

function getCardMonthlyFeeInfo(card, transactions, currentYM) {
  const mode = getCardMonthlyFeeMode(card);
  const feeAmount = mode === 'none' ? 0 : (Number(card.monthlyFee) || 0);
  const refYM = currentYM || getTodayISO().substring(0, 7);
  if (mode === 'none' || feeAmount <= 0) {
    return { mode: 'none', feeAmount: 0, activePendingMonths: [], futurePendingMonths: [], totalEstimatedFees: 0, maxAnticipationSavings: 0 };
  }
  const set = new Set();
  transactions.forEach(t => {
    if (t.accountId !== card.id || t.type !== 'expense' || t.isPaid || isCardFeeTransaction(t)) return;
    const ym = getTransactionEffectiveMonth(t, card);
    if (ym) set.add(ym);
  });
  const activePendingMonths = Array.from(set).sort();
  const futurePendingMonths = activePendingMonths.filter(ym => ym > refYM);
  return {
    mode,
    feeAmount,
    activePendingMonths,
    futurePendingMonths,
    totalEstimatedFees: +(activePendingMonths.length * feeAmount).toFixed(2),
    maxAnticipationSavings: mode === 'on_usage' ? +(futurePendingMonths.length * feeAmount).toFixed(2) : 0
  };
}

function simulateCardAnticipationFeeSavings(card, pendingItems, selectedIds, currentYM) {
  const mode = getCardMonthlyFeeMode(card);
  const feeAmount = mode === 'none' ? 0 : (Number(card.monthlyFee) || 0);
  const refYM = currentYM || getTodayISO().substring(0, 7);
  if (mode !== 'on_usage' || feeAmount <= 0) {
    return { applies: false, feeAmount: 0, clearedFutureMonths: [], remainingFutureMonths: [], estimatedSavings: 0, cancelableFutureFeeIds: [] };
  }
  const nonFeeByMonth = {};
  const pendingFeesByMonth = {};
  pendingItems.forEach(t => {
    const ym = getTransactionEffectiveMonth(t, card);
    if (isCardFeeTransaction(t)) {
      if (!pendingFeesByMonth[ym]) pendingFeesByMonth[ym] = [];
      pendingFeesByMonth[ym].push(t.id);
      return;
    }
    if (!nonFeeByMonth[ym]) nonFeeByMonth[ym] = { total: 0, selected: 0 };
    nonFeeByMonth[ym].total += 1;
    if (selectedIds.has(t.id)) nonFeeByMonth[ym].selected += 1;
  });
  const clearedFutureMonths = [];
  const remainingFutureMonths = [];
  const cancelableFutureFeeIds = [];
  Object.keys(nonFeeByMonth).sort().forEach(ym => {
    const info = nonFeeByMonth[ym];
    const allCleared = info.total > 0 && info.selected === info.total;
    if (ym > refYM) {
      if (allCleared) {
        clearedFutureMonths.push(ym);
        if (pendingFeesByMonth[ym]) cancelableFutureFeeIds.push(...pendingFeesByMonth[ym]);
      } else {
        remainingFutureMonths.push(ym);
      }
    }
  });
  return {
    applies: true,
    feeAmount,
    clearedFutureMonths,
    remainingFutureMonths,
    estimatedSavings: +(clearedFutureMonths.length * feeAmount).toFixed(2),
    cancelableFutureFeeIds
  };
}

// ==========================================
// 4. NAVEGAÇÃO
// ==========================================

let currentView = 'dashboard';
let currentLimitsTab = 'limites';
let currentInvoiceMonth = new Date();

function navigateTo(viewId) {
  currentView = viewId;
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === viewId);
  });
  document.querySelectorAll('.view-section').forEach(el => {
    el.classList.toggle('active', el.id === `view-${viewId}`);
  });

  const titles = {
    dashboard: 'Visão Geral',
    transactions: 'Lançamentos',
    accounts: 'Contas & Cartões',
    limits: 'Limites, Projeção & Anual',
    invoices: 'Faturas de Cartão',
    cashflow: 'Fluxo de Caixa',
    investments: 'Carteira de Investimentos',
    calculators: 'Tabela SAC, Price & Planejamento',
    categories: 'Categorias',
    reports: 'Relatórios & DRE',
    database: 'Base de Dados & Backup'
  };
  document.getElementById('topbar-view-title').textContent = titles[viewId] || 'Controle Financeiro';
  renderCurrentView();
}

function renderCurrentView() {
  if (!appState) return;
  if (typeof ensureExtraModulesState === 'function') ensureExtraModulesState(appState);
  if (currentView === 'dashboard') renderDashboard();
  else if (currentView === 'transactions') renderTransactions();
  else if (currentView === 'accounts') renderAccounts();
  else if (currentView === 'limits') renderLimitsSection();
  else if (currentView === 'invoices') renderInvoices();
  else if (currentView === 'cashflow') renderCashFlow();
  else if (currentView === 'investments' && typeof renderInvestmentsView === 'function') renderInvestmentsView();
  else if (currentView === 'calculators' && typeof renderCalculatorsView === 'function') renderCalculatorsView();
  else if (currentView === 'categories') renderCategories();
  else if (currentView === 'reports') renderReports();
  else if (currentView === 'database') renderDatabase();
}

// ==========================================
// 5. DASHBOARD
// ==========================================

function calculateAccountCurrentBalance(acc) {
  let bal = Number(acc.balance) || 0;
  appState.transactions.forEach(t => {
    if (!t.isPaid) return;
    const targetId = t.paidAccountId || t.accountId;
    if (targetId === acc.id) {
      const val = getTxEffectivePaidAmount(t);
      if (t.type === 'income') bal += val;
      else bal -= val;
    }
  });
  return bal;
}

function renderDashboard() {
  const today = new Date();
  const currentMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const todayISO = getTodayISO();

  const bankAccounts = appState.accounts.filter(a => !isCardAccount(a));
  let totalBankBalance = 0;
  bankAccounts.forEach(acc => {
    totalBankBalance += calculateAccountCurrentBalance(acc);
  });

  let mIncome = 0;
  let mIncomePaid = 0;
  let mExpense = 0;
  let mExpensePaid = 0;
  let mExpensePending = 0;
  const catExpenses = {};

  appState.transactions.forEach(t => {
    if (t.isTransfer || t.excludeFromDre) return;
    const acc = appState.accounts.find(a => a.id === t.accountId);
    const effMonth = getTransactionEffectiveMonth(t, acc);
    if (effMonth === currentMonthStr) {
      const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
      if (t.type === 'income') {
        mIncome += val;
        if (t.isPaid) mIncomePaid += val;
      } else {
        mExpense += val;
        if (t.isPaid) mExpensePaid += val;
        else mExpensePending += val;

        const cat = appState.categories.find(c => c.id === t.categoryId);
        const catName = cat ? cat.name : 'Outros';
        const catColor = cat ? cat.color : '#94a3b8';
        if (!catExpenses[catName]) catExpenses[catName] = { value: 0, color: catColor };
        catExpenses[catName].value += val;
      }
    }
  });

  const netBalance = mIncome - mExpense;

  document.getElementById('metric-total-balance').textContent = formatCurrency(totalBankBalance);
  document.getElementById('metric-month-income').textContent = formatCurrency(mIncome);
  document.getElementById('metric-month-income-sub').textContent = `Recebido: ${formatCurrency(mIncomePaid)}`;
  document.getElementById('metric-month-expense').textContent = formatCurrency(mExpense);
  document.getElementById('metric-month-expense-sub').textContent = `Pago: ${formatCurrency(mExpensePaid)} · Pendente: ${formatCurrency(mExpensePending)}`;

  const netEl = document.getElementById('metric-net-balance');
  netEl.textContent = formatCurrency(netBalance);
  netEl.className = netBalance >= 0 ? 'metric-value val-income' : 'metric-value val-expense';

  // Resumo Rápido de Cartões & Limites
  const cardSummaryContainer = document.getElementById('dashboard-cards-summary');
  const creditCards = appState.accounts.filter(isCardAccount);
  if (creditCards.length === 0) {
    cardSummaryContainer.innerHTML = '<p class="empty-state">Nenhum cartão cadastrado. Clique em "+ Novo Cartão".</p>';
  } else {
    cardSummaryContainer.innerHTML = creditCards.map(card => {
      let monthTotal = 0;
      let futureCommitted = 0;
      appState.transactions.forEach(t => {
        if (t.accountId === card.id && t.type === 'expense') {
          const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
          if (!t.isPaid) futureCommitted += val;
          if (getTransactionEffectiveMonth(t, card) === currentMonthStr) {
            monthTotal += val;
          }
        }
      });
      const limit = Number(card.creditLimit) || 0;
      const available = limit - futureCommitted;
      const pct = limit > 0 ? Math.min(100, Math.round((futureCommitted / limit) * 100)) : 0;

      return `
        <div style="padding: 10px 0; border-bottom: 1px solid var(--border-color);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="color-swatch" style="background:${card.color}"></span>
              <strong style="font-size:0.88rem;">${escapeHtml(card.name)}</strong>
              <span class="text-xs text-muted">Venc. dia ${card.dueDay || 15}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;" class="tabular-nums">
              <div style="text-align:right;">
                <span style="font-size:0.86rem; font-weight:700;">Mês: ${formatCurrency(monthTotal)}</span>
                <span class="meta-sep">·</span>
                <span class="text-xs" style="color:${available >= 0 ? 'var(--success)' : 'var(--danger)'}; font-weight:600;">Disp: ${formatCurrency(available)}</span>
              </div>
              ${futureCommitted > 0 ? `<button type="button" class="btn btn-sm btn-success" onclick="openPayCardDebtModal('${card.id}')" title="Pagar parcelas deste cartão usando outra conta">Quitar</button>` : ''}
            </div>
          </div>
          <div class="progress-bar-container" style="margin: 6px 0 2px;">
            <div class="progress-bar-fill" style="width:${pct}%; background:${pct > 85 ? 'var(--danger)' : card.color}"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Próximos Pagamentos
  const upcomingContainer = document.getElementById('dashboard-upcoming-bills');
  const next30 = new Date();
  next30.setDate(today.getDate() + 30);
  const next30ISO = `${next30.getFullYear()}-${String(next30.getMonth() + 1).padStart(2, '0')}-${String(next30.getDate()).padStart(2, '0')}`;

  const pendingExpenses = appState.transactions
    .filter(t => t.type === 'expense' && !t.isTransfer && !t.isPaid && t.date <= next30ISO)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 7);

  if (pendingExpenses.length === 0) {
    upcomingContainer.innerHTML = '<p class="empty-state">Nenhuma conta pendente para os próximos 30 dias.</p>';
  } else {
    upcomingContainer.innerHTML = `
      <div class="table-responsive" style="border:none;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Vencimento</th>
              <th>Descrição</th>
              <th>Conta</th>
              <th class="text-right">Valor</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            ${pendingExpenses.map(t => {
              const acc = appState.accounts.find(a => a.id === t.accountId);
              const isOverdue = t.date < todayISO;
              const statusTxt = isOverdue ? 'Vencido' : (t.date === todayISO ? 'Vence hoje' : formatDateBR(t.date));
              const statusCls = isOverdue ? 'status-overdue' : 'status-pending';
              return `
                <tr>
                  <td><span class="status-label ${statusCls}">${statusTxt}</span></td>
                  <td>
                    <strong>${escapeHtml(t.description)}</strong>
                    ${t.installmentNumber ? `<span class="text-xs text-muted"> (${t.installmentNumber}/${t.installmentTotal})</span>` : ''}
                  </td>
                  <td class="text-xs">${acc ? escapeHtml(acc.name) : '-'}</td>
                  <td class="text-right val-expense">${formatCurrency(getTxFinalAmount(t))}</td>
                  <td><button type="button" class="btn btn-sm btn-success" onclick="openBaixaModal('${t.id}')">Dar Baixa</button></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  renderMonthlyBarChart('chart-monthly-canvas');
  renderCategoryDoughnutChart('chart-categories-canvas', catExpenses);
}

// ==========================================
// 6. GRÁFICOS EM HTML5 CANVAS (TEMA ADAPTATIVO)
// ==========================================

function getChartPalette() {
  const isDark = currentTheme === 'dark';
  return {
    text: isDark ? '#f1f5f9' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#64748b',
    grid: isDark ? '#1e293b' : '#e2e8f0',
    strokeBg: isDark ? '#0f172a' : '#ffffff'
  };
}

function renderCategoryDoughnutChart(canvasId, catExpenses) {
  const canvas = document.getElementById(canvasId);
  const legendEl = document.getElementById('chart-categories-legend');
  if (!canvas) return;

  const pal = getChartPalette();
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(cx, cy) - 16;
  const innerRadius = radius * 0.62;

  ctx.clearRect(0, 0, width, height);

  const entries = Object.entries(catExpenses).sort((a, b) => b[1].value - a[1].value);
  const total = entries.reduce((sum, item) => sum + item[1].value, 0);

  if (total === 0 || entries.length === 0) {
    ctx.fillStyle = pal.muted;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Nenhuma despesa registrada este mês', cx, cy);
    if (legendEl) legendEl.innerHTML = '';
    return;
  }

  let startAngle = -Math.PI / 2;
  let legendHtml = '';

  entries.forEach(([name, data]) => {
    const slice = (data.value / total) * 2 * Math.PI;
    const endAngle = startAngle + slice;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.arc(cx, cy, innerRadius, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = data.color || '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = pal.strokeBg;
    ctx.lineWidth = 2;
    ctx.stroke();

    startAngle = endAngle;
    const pct = Math.round((data.value / total) * 100);
    legendHtml += `
      <div class="legend-item">
        <span class="legend-color-dot" style="background-color:${data.color}"></span>
        <span>${escapeHtml(name)} · <strong class="tabular-nums">${formatCurrency(data.value)}</strong> (${pct}%)</span>
      </div>
    `;
  });

  ctx.fillStyle = pal.text;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatCurrency(total), cx, cy - 7);
  ctx.fillStyle = pal.muted;
  ctx.font = '11px sans-serif';
  ctx.fillText('Total do Mês', cx, cy + 12);

  if (legendEl) legendEl.innerHTML = legendHtml;
}

function renderMonthlyBarChart(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const pal = getChartPalette();
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  ctx.clearRect(0, 0, width, height);

  const monthsData = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    let inc = 0;
    let exp = 0;

    appState.transactions.forEach(t => {
      if (t.isTransfer || t.excludeFromDre) return;
      const acc = appState.accounts.find(a => a.id === t.accountId);
      if (getTransactionEffectiveMonth(t, acc) === key) {
        const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
        if (t.type === 'income') inc += val;
        else exp += val;
      }
    });
    monthsData.push({ label: formatMonthLabel(key).toUpperCase(), income: inc, expense: exp });
  }

  const pL = 58, pR = 16, pT = 16, pB = 34;
  const cW = width - pL - pR;
  const cH = height - pT - pB;
  const maxVal = Math.max(...monthsData.map(m => Math.max(m.income, m.expense)), 1000);
  const roundedMax = Math.ceil(maxVal / 500) * 500;

  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.fillStyle = pal.muted;
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';

  for (let s = 0; s <= 4; s++) {
    const yVal = (roundedMax / 4) * s;
    const yPos = pT + cH - (s / 4) * cH;
    ctx.beginPath();
    ctx.moveTo(pL, yPos);
    ctx.lineTo(width - pR, yPos);
    ctx.stroke();
    ctx.fillText(yVal >= 1000 ? `R$ ${(yVal / 1000).toFixed(1)}k` : `R$ ${yVal}`, pL - 8, yPos + 3);
  }

  const groupW = cW / monthsData.length;
  const barW = Math.min(22, (groupW - 16) / 2);

  monthsData.forEach((m, idx) => {
    const cx = pL + idx * groupW + groupW / 2;
    const incH = (m.income / roundedMax) * cH;
    const expH = (m.expense / roundedMax) * cH;

    ctx.fillStyle = '#10b981';
    ctx.fillRect(cx - barW - 2, pT + cH - incH, barW, incH);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + 2, pT + cH - expH, barW, expH);

    ctx.fillStyle = pal.text;
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, cx, height - 10);
  });
}

function renderCashFlowChart(canvasId, series) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const pal = getChartPalette();
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  ctx.clearRect(0, 0, width, height);

  if (series.length === 0) {
    ctx.fillStyle = pal.muted;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sem movimentações no período selecionado', width / 2, height / 2);
    return;
  }

  const pL = 68, pR = 20, pT = 18, pB = 30;
  const cW = width - pL - pR;
  const cH = height - pT - pB;

  const vals = series.map(s => s.balance);
  const minVal = Math.min(0, ...vals);
  const maxVal = Math.max(100, ...vals);
  const span = maxVal - minVal || 1;

  ctx.strokeStyle = pal.grid;
  ctx.fillStyle = pal.muted;
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'right';

  for (let i = 0; i <= 4; i++) {
    const v = minVal + (span / 4) * i;
    const y = pT + cH - ((v - minVal) / span) * cH;
    ctx.beginPath();
    ctx.moveTo(pL, y);
    ctx.lineTo(width - pR, y);
    ctx.stroke();
    ctx.fillText(Math.abs(v) >= 1000 ? `R$ ${(v / 1000).toFixed(1)}k` : `R$ ${Math.round(v)}`, pL - 8, y + 3);
  }

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2.5;
  ctx.beginPath();

  series.forEach((pt, idx) => {
    const x = series.length === 1 ? pL + cW / 2 : pL + (idx / (series.length - 1)) * cW;
    const y = pT + cH - ((pt.balance - minVal) / span) * cH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  series.forEach((pt, idx) => {
    const x = series.length === 1 ? pL + cW / 2 : pL + (idx / (series.length - 1)) * cW;
    const y = pT + cH - ((pt.balance - minVal) / span) * cH;
    ctx.fillStyle = pt.balance >= 0 ? '#10b981' : '#ef4444';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

// ==========================================
// 7. LANÇAMENTOS (TRANSAÇÕES)
// ==========================================

let txFilters = {
  type: 'all',
  account: 'all',
  category: 'all',
  paymentMethod: 'all',
  status: 'all',
  period: 'current_month',
  monthPick: '',
  search: '',
  customStart: '',
  customEnd: ''
};
let selectedTxIds = new Set();

function populateFilterOptions() {
  const accSelect = document.getElementById('filter-tx-account');
  if (accSelect) {
    accSelect.innerHTML = `<option value="all" ${txFilters.account === 'all' ? 'selected' : ''}>Todas as Contas</option>` +
      buildGroupedAccountOptions(txFilters.account, false);
  }
  const catSelect = document.getElementById('filter-tx-category');
  if (catSelect) {
    catSelect.innerHTML = '<option value="all">Todas as Categorias</option>' +
      appState.categories.map(c => `<option value="${c.id}" ${txFilters.category === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
  }
}

function getFilteredTransactions() {
  const today = new Date();
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const prevD = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonthKey = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, '0')}`;
  const nextD = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const nextMonthKey = `${nextD.getFullYear()}-${String(nextD.getMonth() + 1).padStart(2, '0')}`;
  const currentYearKey = String(today.getFullYear());
  const todayISO = getTodayISO();

  return appState.transactions.filter(t => {
    if (txFilters.type === 'transfer') {
      if (!t.isTransfer) return false;
    } else if (txFilters.type !== 'all') {
      if (t.isTransfer || t.type !== txFilters.type) return false;
    }
    if (txFilters.account !== 'all' && t.accountId !== txFilters.account && t.paidAccountId !== txFilters.account) return false;
    if (txFilters.category !== 'all' && t.categoryId !== txFilters.category) return false;

    const acc = appState.accounts.find(a => a.id === t.accountId);
    if (txFilters.paymentMethod && txFilters.paymentMethod !== 'all') {
      const effPm = t.paymentMethod || getDefaultPaymentMethod(acc);
      if (effPm !== txFilters.paymentMethod) return false;
    }

    if (txFilters.status === 'paid' && !t.isPaid) return false;
    if (txFilters.status === 'pending' && t.isPaid) return false;
    if (txFilters.status === 'overdue' && (t.isPaid || t.date >= todayISO)) return false;

    const effMonth = getTransactionEffectiveMonth(t, acc);

    if (txFilters.period === 'current_month' && effMonth !== currentMonthKey) return false;
    if (txFilters.period === 'prev_month' && effMonth !== prevMonthKey) return false;
    if (txFilters.period === 'next_month' && effMonth !== nextMonthKey) return false;
    if (txFilters.period === 'month_pick' && txFilters.monthPick && effMonth !== txFilters.monthPick) return false;
    if (txFilters.period === 'current_year' && !effMonth.startsWith(currentYearKey)) return false;
    if (txFilters.period === 'custom') {
      if (txFilters.customStart && t.date < txFilters.customStart) return false;
      if (txFilters.customEnd && t.date > txFilters.customEnd) return false;
    }

    if (txFilters.search) {
      const q = txFilters.search.toLowerCase();
      const m1 = (t.description || '').toLowerCase().includes(q);
      const m2 = (t.notes || '').toLowerCase().includes(q);
      if (!m1 && !m2) return false;
    }
    return true;
  }).sort((a, b) => a.date.localeCompare(b.date));
}

function handleFilterChange() {
  txFilters.type = document.getElementById('filter-tx-type').value;
  txFilters.account = document.getElementById('filter-tx-account').value;
  txFilters.category = document.getElementById('filter-tx-category').value;
  txFilters.paymentMethod = document.getElementById('filter-tx-payment')?.value || 'all';
  txFilters.status = document.getElementById('filter-tx-status').value;
  txFilters.period = document.getElementById('filter-tx-period').value;
  txFilters.monthPick = document.getElementById('filter-tx-month').value;
  txFilters.search = document.getElementById('filter-tx-search').value;
  txFilters.customStart = document.getElementById('filter-tx-start').value;
  txFilters.customEnd = document.getElementById('filter-tx-end').value;

  document.getElementById('filter-month-pick-group').style.display = txFilters.period === 'month_pick' ? 'flex' : 'none';
  document.getElementById('filter-custom-dates').style.display = txFilters.period === 'custom' ? 'flex' : 'none';
  renderTransactions();
}

function hasActiveTxFilters() {
  return (
    (txFilters.search || '').trim() !== '' ||
    txFilters.type !== 'all' ||
    txFilters.account !== 'all' ||
    txFilters.category !== 'all' ||
    (txFilters.paymentMethod && txFilters.paymentMethod !== 'all') ||
    txFilters.status !== 'all' ||
    txFilters.period !== 'current_month' ||
    txFilters.customStart !== '' ||
    txFilters.customEnd !== ''
  );
}

function clearTxSearch() {
  const el = document.getElementById('filter-tx-search');
  if (el) el.value = '';
  txFilters.search = '';
  renderTransactions();
}

function clearTxFilters() {
  const curYM = getTodayISO().substring(0, 7);
  txFilters = {
    type: 'all',
    account: 'all',
    category: 'all',
    paymentMethod: 'all',
    status: 'all',
    period: 'current_month',
    monthPick: curYM,
    search: '',
    customStart: '',
    customEnd: ''
  };

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  setVal('filter-tx-search', '');
  setVal('filter-tx-type', 'all');
  setVal('filter-tx-account', 'all');
  setVal('filter-tx-category', 'all');
  setVal('filter-tx-payment', 'all');
  setVal('filter-tx-status', 'all');
  setVal('filter-tx-period', 'current_month');
  setVal('filter-tx-month', curYM);
  setVal('filter-tx-start', '');
  setVal('filter-tx-end', '');

  const monthPickGroup = document.getElementById('filter-month-pick-group');
  if (monthPickGroup) monthPickGroup.style.display = 'none';
  const customDates = document.getElementById('filter-custom-dates');
  if (customDates) customDates.style.display = 'none';

  renderTransactions();
}

function renderTransactions() {
  populateFilterOptions();

  const clearSearchBtn = document.getElementById('btn-clear-tx-search');
  if (clearSearchBtn) {
    clearSearchBtn.style.display = (txFilters.search || '').trim() ? 'flex' : 'none';
  }
  const clearFiltersBtn = document.getElementById('btn-clear-tx-filters');
  if (clearFiltersBtn) {
    const active = hasActiveTxFilters();
    clearFiltersBtn.disabled = !active;
    clearFiltersBtn.style.opacity = active ? '1' : '0.5';
    clearFiltersBtn.style.borderColor = active ? 'var(--primary)' : '';
    clearFiltersBtn.style.color = active ? 'var(--primary)' : '';
  }

  const filtered = getFilteredTransactions();

  let totRec = 0, totDesp = 0, totPend = 0;
  filtered.forEach(t => {
    if (t.isTransfer || t.excludeFromDre) return;
    const v = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
    if (t.type === 'income') totRec += v;
    else {
      totDesp += v;
      if (!t.isPaid) totPend += v;
    }
  });

  document.getElementById('tx-filter-count').textContent = `${filtered.length} lançamento(s)`;
  document.getElementById('tx-filter-totals').innerHTML =
    `Receitas: <span class="val-income">${formatCurrency(totRec)}</span> <span class="meta-sep">·</span> Despesas: <span class="val-expense">${formatCurrency(totDesp)}</span> <span class="meta-sep">·</span> Pendente: <strong class="tabular-nums">${formatCurrency(totPend)}</strong>`;

  const bulkBar = document.getElementById('tx-bulk-bar');
  if (selectedTxIds.size > 0) {
    bulkBar.style.display = 'flex';
    document.getElementById('bulk-selected-count').textContent = `${selectedTxIds.size} selecionado(s)`;
  } else {
    bulkBar.style.display = 'none';
  }

  const tbody = document.getElementById('tx-table-body');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Nenhum lançamento encontrado para estes filtros.</td></tr>';
    return;
  }

  const todayISO = getTodayISO();
  tbody.innerHTML = filtered.map(t => {
    const acc = appState.accounts.find(a => a.id === t.accountId);
    const paidAcc = t.paidAccountId ? appState.accounts.find(a => a.id === t.paidAccountId) : null;
    const cat = appState.categories.find(c => c.id === t.categoryId);
    const isOverdue = !t.isPaid && t.date < todayISO;
    const pont = t.isPaid ? getPunctualityInfo(t.date, t.paidDate) : null;

    let statusHtml = '';
    if (t.isPaid) {
      statusHtml = `<span class="status-label status-paid">Pago</span>`;
      if (pont) statusHtml += `<div class="text-xs ${pont.cls}">${pont.text}</div>`;
    } else if (isOverdue) {
      statusHtml = `<span class="status-label status-overdue">Vencido</span>`;
    } else {
      statusHtml = `<span class="status-label status-pending">Pendente</span>`;
    }

    const finalVal = getTxEffectivePaidAmount(t);
    const adjParts = [];
    if (t.fine) adjParts.push(`Multa +${formatCurrency(t.fine)}`);
    if (t.interest) adjParts.push(`Juros +${formatCurrency(t.interest)}`);
    if (t.addition) adjParts.push(`Acr +${formatCurrency(t.addition)}`);
    if (t.discount) adjParts.push(`Desc -${formatCurrency(t.discount)}`);

    return `
      <tr>
        <td><input type="checkbox" onchange="toggleSelectTx('${t.id}')" ${selectedTxIds.has(t.id) ? 'checked' : ''}></td>
        <td>${statusHtml}</td>
        <td>
          <strong class="tabular-nums">${formatDateBR(t.date)}</strong>
          ${t.purchaseDate && t.purchaseDate !== t.date ? `<div class="text-xs" style="color:#4f46e5;">Compra: ${formatDateBR(t.purchaseDate)}</div>` : ''}
          ${t.isPaid && t.paidDate ? `<div class="text-xs text-muted">Pgto: ${formatDateBR(t.paidDate)}</div>` : ''}
        </td>
        <td>
          <strong>${escapeHtml(t.description)}</strong>
          ${t.installmentNumber ? `<span class="text-xs text-muted"> · ${t.installmentNumber}/${t.installmentTotal}</span>` : ''}
          ${t.isEntry ? `<span class="text-xs" style="color:var(--primary); font-weight:600;"> · Entrada</span>` : ''}
          ${t.isTransfer ? `<span class="text-xs" style="color:var(--primary); font-weight:600;"> · Transferência</span>` : ''}
          ${t.isLoan ? `<span class="text-xs" style="color:#d97706; font-weight:600;"> · Empréstimo</span>` : ''}
          ${t.notes ? `<div class="text-xs text-muted">${escapeHtml(t.notes)}</div>` : ''}
        </td>
        <td>
          <span style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem;">
            <span class="color-swatch" style="background:${cat ? cat.color : '#94a3b8'}"></span>
            ${t.isTransfer ? 'Transferência Interna' : (cat ? escapeHtml(cat.name) : 'Geral')}
          </span>
        </td>
        <td>
          <div style="font-size:0.82rem; font-weight:600;">${acc ? escapeHtml(acc.name) : '-'}</div>
          <div class="text-xs text-muted">
            ${escapeHtml(getPaymentMethodLabel(t.paymentMethod, acc))}${paidAcc && paidAcc.id !== acc?.id ? ` · Pago via: ${escapeHtml(paidAcc.name)}` : ''}
          </div>
        </td>
        <td class="text-right">
          <div class="${t.type === 'income' ? 'val-income' : 'val-expense'}">${t.type === 'income' ? '+' : '-'} ${formatCurrency(finalVal)}</div>
          ${adjParts.length > 0 ? `<div class="text-xs text-muted">${adjParts.join(' · ')}</div>` : ''}
        </td>
        <td>
          <div style="display:flex; gap:5px;">
            ${!t.isPaid
              ? `<button type="button" class="btn btn-sm btn-success" onclick="openBaixaModal('${t.id}')">Baixa</button>`
              : `<button type="button" class="btn btn-sm btn-outline" onclick="reabrirTransacao('${t.id}')">Reabrir</button>`}
            <button type="button" class="btn btn-sm btn-outline" onclick="openEditTxModal('${t.id}')" title="Editar">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="deleteTx('${t.id}')" title="Excluir">×</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function toggleSelectAllTx() {
  const master = document.getElementById('tx-select-all');
  const filtered = getFilteredTransactions();
  if (master.checked) filtered.forEach(t => selectedTxIds.add(t.id));
  else selectedTxIds.clear();
  renderTransactions();
}

function toggleSelectTx(id) {
  if (selectedTxIds.has(id)) selectedTxIds.delete(id);
  else selectedTxIds.add(id);
  renderTransactions();
}

function applyBatchPayment(targetIds, fromAccId, payDate, totalDiscount, paymentMethod) {
  if (targetIds.length === 0) return;
  const idSet = new Set(targetIds);
  const targets = appState.transactions
    .filter(t => idSet.has(t.id))
    .sort((a, b) => a.date.localeCompare(b.date));

  let remDiscount = Math.max(0, totalDiscount);
  targets.forEach(t => {
    const origFinal = getTxFinalAmount(t);
    const applied = Math.min(origFinal, remDiscount);
    remDiscount = +(remDiscount - applied).toFixed(2);
    t.discount = +((Number(t.discount) || 0) + applied).toFixed(2);
    t.isPaid = true;
    t.paidDate = payDate;
    t.paidAccountId = fromAccId;
    t.paidAmount = Math.max(0, +(origFinal - applied).toFixed(2));
    if (paymentMethod) t.paymentMethod = paymentMethod;
  });
}

let bulkPayTargetsCache = [];
function openBulkPayModal() {
  if (selectedTxIds.size === 0) return;
  const unpaid = appState.transactions.filter(t => selectedTxIds.has(t.id) && !t.isPaid);
  bulkPayTargetsCache = unpaid.length > 0 ? unpaid : appState.transactions.filter(t => selectedTxIds.has(t.id));

  document.getElementById('bulk-pay-count-label').textContent = `${bulkPayTargetsCache.length} lançamento(s) selecionado(s)`;
  document.getElementById('bulk-pay-date').value = getTodayISO();
  document.getElementById('bulk-pay-discount').value = '';
  const pmSel = document.getElementById('bulk-pay-method');
  if (pmSel) pmSel.value = 'pix';
  const bankAcc = appState.accounts.find(a => !isCardAccount(a)) || appState.accounts[0];
  document.getElementById('bulk-pay-from-acc').innerHTML = buildGroupedAccountOptions(bankAcc ? bankAcc.id : '', true);
  updateBulkPaySummary();
  openModal('modal-bulk-pay');
}

function updateBulkPaySummary() {
  const sum = bulkPayTargetsCache.reduce((s, t) => s + getTxFinalAmount(t), 0);
  const disc = parseMoney(document.getElementById('bulk-pay-discount').value);
  const finalPay = Math.max(0, +(sum - disc).toFixed(2));
  document.getElementById('bulk-pay-final-val').textContent = formatCurrency(finalPay);
}

function confirmBulkPay(e) {
  e.preventDefault();
  const fromAccId = document.getElementById('bulk-pay-from-acc').value;
  const payDate = document.getElementById('bulk-pay-date').value || getTodayISO();
  const disc = parseMoney(document.getElementById('bulk-pay-discount').value);
  const payMethod = document.getElementById('bulk-pay-method')?.value || 'pix';
  applyBatchPayment(bulkPayTargetsCache.map(t => t.id), fromAccId, payDate, disc, payMethod);
  const acc = appState.accounts.find(a => a.id === fromAccId);
  selectedTxIds.clear();
  persistState();
  closeModal('modal-bulk-pay');
  renderCurrentView();
  showToast(`${bulkPayTargetsCache.length} lançamento(s) pago(s) via ${acc ? acc.name : 'conta escolhida'}.`);
}

async function bulkDelete() {
  if (selectedTxIds.size === 0) return;
  const ok = await showConfirmModal('Excluir Lançamentos', `Deseja excluir ${selectedTxIds.size} lançamento(s) selecionado(s)?`);
  if (!ok) return;
  const transferGroups = new Set();
  appState.transactions.forEach(t => {
    if (selectedTxIds.has(t.id) && t.transferGroupId) transferGroups.add(t.transferGroupId);
  });
  appState.transactions = appState.transactions.filter(
    t => !selectedTxIds.has(t.id) && !(t.transferGroupId && transferGroups.has(t.transferGroupId))
  );
  selectedTxIds.clear();
  persistState();
  renderTransactions();
  showToast('Lançamentos excluídos.');
}

// ==========================================
// 8. CONTAS & CARTÕES
// ==========================================

function jumpToAccountTransactions(accountId, status) {
  const acc = appState.accounts.find(a => a.id === accountId);
  if (!acc) return;
  closeModal('modal-account-statement');
  txFilters = {
    type: 'all',
    account: acc.id,
    category: 'all',
    paymentMethod: 'all',
    status: status || 'all',
    period: 'all',
    monthPick: getTodayISO().substring(0, 7),
    search: '',
    customStart: '',
    customEnd: ''
  };
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setVal('filter-tx-search', '');
  setVal('filter-tx-type', 'all');
  setVal('filter-tx-category', 'all');
  setVal('filter-tx-payment', 'all');
  setVal('filter-tx-status', txFilters.status);
  setVal('filter-tx-period', 'all');
  const mpg = document.getElementById('filter-month-pick-group');
  if (mpg) mpg.style.display = 'none';
  const cd = document.getElementById('filter-custom-dates');
  if (cd) cd.style.display = 'none';
  navigateTo('transactions');
  showToast(`Filtrando lançamentos de "${acc.name}" (${status === 'paid' ? 'Pagos' : status === 'pending' ? 'Pendentes' : 'Todos'} · Todos os períodos).`);
}

function openAccountStatementModal(accountId) {
  const acc = appState.accounts.find(a => a.id === accountId);
  if (!acc) return;
  const isCard = isCardAccount(acc);
  const initialBal = Number(acc.balance) || 0;

  const matching = appState.transactions
    .filter(t => {
      if (isCard) return t.accountId === acc.id && t.type === 'expense' && !t.isPaid;
      if (!t.isPaid) return false;
      return (t.paidAccountId || t.accountId) === acc.id;
    })
    .sort((a, b) => (a.paidDate || a.date).localeCompare(b.paidDate || b.date));

  let totalIn = 0, totalOut = 0, running = isCard ? 0 : initialBal;
  const rows = matching.map(t => {
    const val = isCard ? getTxFinalAmount(t) : getTxEffectivePaidAmount(t);
    if (isCard) { totalOut += val; running += val; }
    else if (t.type === 'income') { totalIn += val; running += val; }
    else { totalOut += val; running -= val; }
    const origAcc = appState.accounts.find(a => a.id === t.accountId);
    return { tx: t, val, running, origAcc };
  });

  const finalTotal = isCard ? totalOut : initialBal + totalIn - totalOut;

  document.getElementById('stmt-modal-title').textContent = isCard
    ? `Composição do Limite Comprometido — ${acc.name}`
    : `Composição do Saldo — ${acc.name}`;
  document.getElementById('stmt-modal-subtitle').textContent = isCard
    ? 'Todos os lançamentos em aberto que consomem o limite deste cartão.'
    : 'Todos os lançamentos pagos (inclusive faturas/compras de cartão pagas via esta conta) que formam o saldo atual.';
  document.getElementById('stmt-col-date').textContent = isCard ? 'Vencimento' : 'Data Pgto';
  document.getElementById('stmt-col-running').textContent = isCard ? 'Acumulado' : 'Saldo Acumulado';

  const summaryGrid = document.getElementById('stmt-summary-grid');
  if (!isCard) {
    summaryGrid.innerHTML = `
      <div class="subtle-box"><div class="text-xs text-muted">Saldo Inicial</div><strong class="tabular-nums">${formatCurrency(initialBal)}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">(+) Entradas Pagas</div><strong class="tabular-nums val-income">+${formatCurrency(totalIn)}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">(-) Saídas Pagas</div><strong class="tabular-nums val-expense">-${formatCurrency(totalOut)}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">(=) Saldo Atual</div><strong class="tabular-nums ${finalTotal >= 0 ? 'val-income' : 'val-expense'}">${formatCurrency(finalTotal)}</strong></div>
    `;
  } else {
    summaryGrid.innerHTML = `
      <div class="subtle-box"><div class="text-xs text-muted">Itens em Aberto</div><strong class="tabular-nums">${rows.length}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">Limite Total</div><strong class="tabular-nums">${formatCurrency(acc.creditLimit || 0)}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">Comprometido</div><strong class="tabular-nums val-expense">${formatCurrency(finalTotal)}</strong></div>
      <div class="subtle-box"><div class="text-xs text-muted">Disponível</div><strong class="tabular-nums val-income">${formatCurrency((acc.creditLimit || 0) - finalTotal)}</strong></div>
    `;
  }

  const tbody = document.getElementById('stmt-tbody');
  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Nenhum lançamento compondo este valor.</td></tr>';
  } else {
    tbody.innerHTML = rows.map(r => {
      const fromOther = r.origAcc && r.origAcc.id !== acc.id;
      const inst = r.tx.installmentNumber ? ` (${r.tx.installmentNumber}/${r.tx.installmentTotal})` : '';
      const sub = fromOther
        ? `Origem: ${escapeHtml(r.origAcc.name)} · Pago via ${escapeHtml(acc.name)}`
        : escapeHtml(getPaymentMethodLabel(r.tx.paymentMethod, r.origAcc));
      return `
        <tr>
          <td class="tabular-nums">${formatDateBR(isCard ? r.tx.date : (r.tx.paidDate || r.tx.date))}</td>
          <td>
            <div style="font-weight:600;">${escapeHtml(r.tx.description)}${inst}</div>
            <div class="text-xs text-muted">${sub}${r.tx.notes ? ` · ${escapeHtml(r.tx.notes)}` : ''}</div>
          </td>
          <td class="text-right tabular-nums ${!isCard && r.tx.type === 'income' ? 'val-income' : 'val-expense'}" style="font-weight:700;">
            ${!isCard && r.tx.type === 'income' ? '+' : '-'} ${formatCurrency(r.val)}
          </td>
          <td class="text-right tabular-nums ${isCard ? '' : (r.running >= 0 ? 'val-income' : 'val-expense')}" style="font-weight:600;">
            ${formatCurrency(r.running)}
          </td>
          <td class="text-right">
            <button type="button" class="btn btn-sm btn-outline" onclick="closeModal('modal-account-statement'); openEditTxModal('${r.tx.id}')">Editar</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  const jumpBtn = document.getElementById('stmt-jump-btn');
  jumpBtn.onclick = () => jumpToAccountTransactions(acc.id, isCard ? 'pending' : 'paid');
  openModal('modal-account-statement');
}

function renderAccounts() {
  const bankGrid = document.getElementById('accounts-bank-grid');
  const cardsGrid = document.getElementById('accounts-cards-grid');
  if (!cardsGrid) return;

  const banks = appState.accounts.filter(a => !isCardAccount(a));
  const cards = appState.accounts.filter(isCardAccount);

  if (bankGrid) {
    bankGrid.innerHTML = banks.length === 0
      ? '<p class="empty-state">Nenhuma conta bancária cadastrada.</p>'
      : banks.map(acc => {
          const currentBal = calculateAccountCurrentBalance(acc);
          return `
            <div class="account-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:12px;">
              <div>
                <div class="account-top">
                  <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span class="color-swatch" style="background:${acc.color || '#3b82f6'}; width:12px; height:12px;"></span>
                      <strong style="font-size:1.05rem;">${escapeHtml(acc.name)}</strong>
                    </div>
                    <div class="text-xs text-muted" style="margin-top:3px;">${escapeHtml(acc.bank || '')} · ${getAccountDisplayName(acc)}</div>
                  </div>
                  <div style="display:flex; gap:5px;">
                    <button type="button" class="btn btn-sm btn-outline" onclick="openEditAccountModal('${acc.id}')">Editar</button>
                    <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="deleteAccount('${acc.id}')">×</button>
                  </div>
                </div>
                <div>
                  <div class="account-balance-label">Saldo Atual</div>
                  <div class="account-balance-value ${currentBal >= 0 ? 'val-income' : 'val-expense'}">${formatCurrency(currentBal)}</div>
                  <div class="text-xs text-muted" style="margin-top:4px;">Saldo Inicial: ${formatCurrency(acc.balance || 0)}</div>
                </div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; padding-top:10px; border-top:1px solid var(--border);">
                <button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="openAccountStatementModal('${acc.id}')">Ver Composição</button>
                <button type="button" class="btn btn-sm btn-outline" style="flex:1;" onclick="jumpToAccountTransactions('${acc.id}', 'paid')">Filtrar Lançamentos</button>
              </div>
            </div>
          `;
        }).join('');
  }

  cardsGrid.innerHTML = cards.length === 0
    ? '<p class="empty-state">Nenhum cartão cadastrado. Clique em "+ Novo Cartão / Limite".</p>'
    : cards.map(acc => {
        let committed = 0;
        appState.transactions.forEach(t => {
          if (t.accountId === acc.id && t.type === 'expense' && !t.isPaid) {
            committed += getTxFinalAmount(t);
          }
        });
        const limit = Number(acc.creditLimit) || 0;
        const available = limit - committed;
        const pct = limit > 0 ? Math.min(100, Math.round((committed / limit) * 100)) : 0;
        const feeInfo = getCardMonthlyFeeInfo(acc, appState.transactions);
        const feeHtml = feeInfo.mode !== 'none' ? `
          <div style="margin-top:10px; padding:8px 10px; border-radius:8px; border:1px solid rgba(217,119,6,0.35); background:rgba(245,158,11,0.08); font-size:0.75rem;">
            <div style="display:flex; justify-content:space-between; gap:8px; font-weight:600;">
              <span>Anuidade ${feeInfo.mode === 'fixed' ? 'fixa' : 'por uso'}: <strong class="tabular-nums">${formatCurrency(feeInfo.feeAmount)}/mês</strong></span>
              ${feeInfo.mode === 'on_usage' && feeInfo.activePendingMonths.length > 0 ? `<span class="tabular-nums">${feeInfo.activePendingMonths.length} mês(es) = ${formatCurrency(feeInfo.totalEstimatedFees)}</span>` : ''}
            </div>
            ${feeInfo.mode === 'on_usage' && feeInfo.maxAnticipationSavings > 0 ? `<div style="margin-top:3px; color:var(--success); font-weight:600;">Antecipando ${feeInfo.futurePendingMonths.length} fatura(s) futura(s), economia estimada de até ${formatCurrency(feeInfo.maxAnticipationSavings)}.</div>` : ''}
          </div>
        ` : '';

        return `
          <div class="account-card" style="display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div class="account-top">
                <div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="color-swatch" style="background:${acc.color || '#820ad1'}; width:12px; height:12px;"></span>
                    <strong style="font-size:1.05rem;">${escapeHtml(acc.name)}</strong>
                  </div>
                  <div class="text-xs text-muted" style="margin-top:3px;">Fecha dia ${acc.closingDay || 10} · Vence dia ${acc.dueDay || 15}</div>
                </div>
                <div style="display:flex; gap:5px;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="openEditAccountModal('${acc.id}')">Editar</button>
                  <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="deleteAccount('${acc.id}')">×</button>
                </div>
              </div>
              <div>
                <div style="display:flex; justify-content:space-between; align-items:baseline;">
                  <div>
                    <div class="account-balance-label">Comprometido Futuro</div>
                    <div class="account-balance-value val-expense" style="font-size:1.25rem;">${formatCurrency(committed)}</div>
                  </div>
                  <div style="text-align:right;">
                    <div class="account-balance-label">Limite Disponível</div>
                    <div style="font-size:1.15rem; font-weight:700; color:${available >= 0 ? 'var(--success)' : 'var(--danger)'}" class="tabular-nums">${formatCurrency(available)}</div>
                  </div>
                </div>
                <div class="progress-bar-container">
                  <div class="progress-bar-fill" style="width:${pct}%; background:${pct > 85 ? 'var(--danger)' : acc.color}"></div>
                </div>
                <div style="display:flex; justify-content:space-between;" class="text-xs text-muted">
                  <span>Limite Total: ${formatCurrency(limit)}</span>
                  <span>${pct}% utilizado</span>
                </div>
                ${feeHtml}
              </div>
            </div>
            <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border); display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="openAccountStatementModal('${acc.id}')">Ver Composição</button>
                <button type="button" class="btn btn-sm btn-outline" style="flex:1;" onclick="jumpToAccountTransactions('${acc.id}', 'pending')">Filtrar Lançamentos</button>
              </div>
              ${committed > 0 ? `<button type="button" class="btn btn-sm btn-success" style="width:100%;" onclick="openPayCardDebtModal('${acc.id}')">Pagar Parcelas / Dívida com Outra Conta</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
}

// ==========================================
// 9. LIMITES, PROJEÇÃO MENSAL & RESUMO ANUAL
// ==========================================

function switchLimitsTab(tab) {
  currentLimitsTab = tab;
  document.querySelectorAll('[data-limtab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.limtab === tab);
  });
  document.getElementById('limits-panel-limites').style.display = tab === 'limites' ? 'block' : 'none';
  document.getElementById('limits-panel-projecao').style.display = tab === 'projecao' ? 'block' : 'none';
  document.getElementById('limits-panel-anual').style.display = tab === 'anual' ? 'block' : 'none';
  renderLimitsSection();
}

function renderLimitsSection() {
  const monthInput = document.getElementById('limits-month-select');
  const refMonth = (monthInput && monthInput.value) || getTodayISO().substring(0, 7);
  const cards = appState.accounts.filter(isCardAccount);

  // 1) Controle de Limites
  const pLim = document.getElementById('limits-panel-limites');
  let sumLimit = 0, sumMonthPend = 0, sumMonthPaid = 0, sumFuture = 0;

  const limRows = cards.map(card => {
    let pendMes = 0, pagoMes = 0, futurePend = 0;
    appState.transactions.forEach(t => {
      if (t.accountId === card.id && t.type === 'expense') {
        const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
        if (!t.isPaid) futurePend += val;
        if (getTransactionEffectiveMonth(t, card) === refMonth) {
          if (t.isPaid) pagoMes += val;
          else pendMes += val;
        }
      }
    });
    const lim = Number(card.creditLimit) || 0;
    const disp = lim - futurePend;
    sumLimit += lim;
    sumMonthPend += pendMes;
    sumMonthPaid += pagoMes;
    sumFuture += futurePend;

    return `
      <tr>
        <td>
          <span style="display:inline-flex; align-items:center; gap:8px;">
            <span class="color-swatch" style="background:${card.color}"></span>
            <strong>${escapeHtml(card.name)}</strong>
          </span>
        </td>
        <td class="text-right tabular-nums">${formatCurrency(lim)}</td>
        <td class="text-right val-expense">${formatCurrency(pendMes)}</td>
        <td class="text-right val-income">${formatCurrency(pagoMes)}</td>
        <td class="text-right tabular-nums">${formatCurrency(futurePend)}</td>
        <td class="text-right tabular-nums" style="font-weight:700; color:${disp >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatCurrency(disp)}</td>
        <td class="text-xs text-muted">${String(card.dueDay || 15).padStart(2, '0')}/MÊS</td>
        <td><button type="button" class="btn btn-sm btn-outline" onclick="openEditAccountModal('${card.id}')">Ajustar</button></td>
      </tr>
    `;
  }).join('');

  pLim.innerHTML = `
    <div class="card" style="padding:0; overflow:hidden;">
      <div class="card-header" style="padding:16px 20px; margin:0; border-bottom:1px solid var(--border-color);">
        <h3 class="card-title">Controle de Limites (${formatMonthLabel(refMonth).toUpperCase()})</h3>
        <button type="button" class="btn btn-sm btn-primary" onclick="openNewAccountModal('credit')">+ Novo Cartão</button>
      </div>
      <div class="table-responsive" style="border:none; border-radius:0;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cartão / Limite</th>
              <th class="text-right">Limite Total</th>
              <th class="text-right">Pendente (${formatMonthLabel(refMonth)})</th>
              <th class="text-right">Pago (${formatMonthLabel(refMonth)})</th>
              <th class="text-right">Comprometido Futuro</th>
              <th class="text-right">Limite Disponível</th>
              <th>Vencimento</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            ${limRows || '<tr><td colspan="8" class="empty-state">Nenhum cartão cadastrado.</td></tr>'}
          </tbody>
          <tfoot>
            <tr style="background: var(--bg-subtle); font-weight:700;">
              <td>TOTAL</td>
              <td class="text-right tabular-nums">${formatCurrency(sumLimit)}</td>
              <td class="text-right val-expense">${formatCurrency(sumMonthPend)}</td>
              <td class="text-right val-income">${formatCurrency(sumMonthPaid)}</td>
              <td class="text-right tabular-nums">${formatCurrency(sumFuture)}</td>
              <td class="text-right tabular-nums">${formatCurrency(sumLimit - sumFuture)}</td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;

  // 2) Projeção Mensal (Cartões x Próximos 8 Meses)
  const pProj = document.getElementById('limits-panel-projecao');
  const [ry, rm] = refMonth.split('-').map(Number);
  const monthsCols = [];
  for (let i = 0; i < 8; i++) {
    const d = new Date(ry, rm - 1 + i, 1);
    monthsCols.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const colTotals = {};
  monthsCols.forEach(mk => colTotals[mk] = 0);

  const projRows = cards.map(card => {
    const cells = monthsCols.map(mk => {
      let tot = 0;
      appState.transactions.forEach(t => {
        if (t.accountId === card.id && t.type === 'expense' && getTransactionEffectiveMonth(t, card) === mk) {
          tot += t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
        }
      });
      colTotals[mk] += tot;
      return `<td class="text-right tabular-nums" style="color:${tot > 0 ? 'var(--text-main)' : 'var(--text-light)'}; font-weight:${tot > 0 ? '600' : '400'};">${formatCurrency(tot)}</td>`;
    }).join('');

    return `
      <tr>
        <td>
          <span style="display:inline-flex; align-items:center; gap:8px;">
            <span class="color-swatch" style="background:${card.color}"></span>
            <strong>${escapeHtml(card.name)}</strong>
          </span>
        </td>
        <td class="text-right tabular-nums text-muted">${formatCurrency(card.creditLimit || 0)}</td>
        ${cells}
      </tr>
    `;
  }).join('');

  pProj.innerHTML = `
    <div class="card" style="padding:0; overflow:hidden;">
      <div class="card-header" style="padding:16px 20px; margin:0; border-bottom:1px solid var(--border-color);">
        <h3 class="card-title">Projeção Mensal de Comprometimento (Cartões x Próximos Meses)</h3>
      </div>
      <div class="table-responsive" style="border:none; border-radius:0;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cartão</th>
              <th class="text-right">Limite Total</th>
              ${monthsCols.map(mk => `<th class="text-right">${formatMonthLabel(mk)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${projRows || '<tr><td colspan="10" class="empty-state">Nenhum cartão cadastrado.</td></tr>'}
          </tbody>
          <tfoot>
            <tr style="background: var(--bg-subtle); font-weight:700;">
              <td colspan="2">TOTAL MENSAL DOS CARTÕES</td>
              ${monthsCols.map(mk => `<td class="text-right tabular-nums">${formatCurrency(colTotals[mk])}</td>`).join('')}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;

  // 3) Resumo Anual / Mês a Mês
  const pAnual = document.getElementById('limits-panel-anual');
  const monthGroups = {};
  appState.transactions.forEach(t => {
    if (t.isTransfer || t.excludeFromDre) return;
    const acc = appState.accounts.find(a => a.id === t.accountId);
    const ym = getTransactionEffectiveMonth(t, acc);
    if (!monthGroups[ym]) monthGroups[ym] = { income: 0, expense: 0, paid: 0, pending: 0 };
    const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
    if (t.type === 'income') {
      monthGroups[ym].income += val;
    } else {
      monthGroups[ym].expense += val;
      if (t.isPaid) monthGroups[ym].paid += val;
      else monthGroups[ym].pending += val;
    }
  });

  const sortedMonths = Object.keys(monthGroups).sort();
  pAnual.innerHTML = `
    <div class="card" style="padding:0; overflow:hidden;">
      <div class="card-header" style="padding:16px 20px; margin:0; border-bottom:1px solid var(--border-color);">
        <h3 class="card-title">Resumo Anual / Mês a Mês (clique em um mês para ver lançamentos)</h3>
      </div>
      <div class="table-responsive" style="border:none; border-radius:0;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mês</th>
              <th>Ano</th>
              <th class="text-right">Receitas</th>
              <th class="text-right">Despesas Totais</th>
              <th class="text-right">Já Pago</th>
              <th class="text-right">Pendente</th>
              <th class="text-right">Saldo do Mês</th>
            </tr>
          </thead>
          <tbody>
            ${sortedMonths.length === 0 ? '<tr><td colspan="7" class="empty-state">Sem dados lançados.</td></tr>' : sortedMonths.map(ym => {
              const g = monthGroups[ym];
              const [yr, mo] = ym.split('-');
              const saldo = g.income - g.expense;
              return `
                <tr class="row-clickable" onclick="jumpToMonthTransactions('${ym}')">
                  <td><strong>${MESES_PT[parseInt(mo, 10) - 1] || mo}</strong></td>
                  <td class="tabular-nums">${yr}</td>
                  <td class="text-right val-income">${formatCurrency(g.income)}</td>
                  <td class="text-right tabular-nums">${formatCurrency(g.expense)}</td>
                  <td class="text-right val-income">${formatCurrency(g.paid)}</td>
                  <td class="text-right val-expense">${formatCurrency(g.pending)}</td>
                  <td class="text-right tabular-nums" style="font-weight:700; color:${saldo >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatCurrency(saldo)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function jumpToMonthTransactions(ym) {
  txFilters.period = 'month_pick';
  txFilters.monthPick = ym;
  document.getElementById('filter-tx-period').value = 'month_pick';
  document.getElementById('filter-tx-month').value = ym;
  document.getElementById('filter-month-pick-group').style.display = 'flex';
  navigateTo('transactions');
}

// ==========================================
// 10. FATURAS DE CARTÃO
// ==========================================

function renderInvoices() {
  const monthLabel = currentInvoiceMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  document.getElementById('invoice-month-display').textContent = monthLabel.toUpperCase();

  const year = currentInvoiceMonth.getFullYear();
  const month = currentInvoiceMonth.getMonth() + 1;
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;

  const container = document.getElementById('invoices-container');
  const cards = appState.accounts.filter(isCardAccount);

  if (cards.length === 0) {
    container.innerHTML = '<div class="card"><p class="empty-state">Nenhum cartão cadastrado.</p></div>';
    return;
  }

  container.innerHTML = cards.map(card => {
    const txs = appState.transactions.filter(t =>
      t.accountId === card.id && t.type === 'expense' && getTransactionEffectiveMonth(t, card) === monthKey
    ).sort((a, b) => a.date.localeCompare(b.date));

    let total = 0, pending = 0;
    txs.forEach(t => {
      const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
      total += val;
      if (!t.isPaid) pending += val;
    });

    const allPaid = txs.length > 0 && pending === 0;
    const statusText = allPaid ? '<span class="status-label status-paid">Fatura Paga</span>' :
      (pending > 0 ? '<span class="status-label status-pending">Fatura Aberta</span>' : '<span class="text-xs text-muted">Sem lançamentos</span>');

    const feeMode = getCardMonthlyFeeMode(card);
    const feeVal = feeMode === 'none' ? 0 : (Number(card.monthlyFee) || 0);
    const hasLaunchedFee = txs.some(isCardFeeTransaction);
    const hasUsageInMonth = txs.some(t => !isCardFeeTransaction(t));
    const shouldSuggestFee = feeMode !== 'none' && !hasLaunchedFee && (feeMode === 'fixed' || hasUsageInMonth);
    const isFeeExempt = feeMode === 'on_usage' && !hasUsageInMonth && !hasLaunchedFee;

    const feeBannerHtml = shouldSuggestFee
      ? `<div style="margin-bottom:12px; padding:10px 12px; border-radius:8px; border:1px solid rgba(217,119,6,0.4); background:rgba(245,158,11,0.08); display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; font-size:0.8rem;">
          <div>
            <strong>Anuidade mensal prevista (${feeMode === 'fixed' ? 'fixa' : 'por uso'}): ${formatCurrency(feeVal)}</strong>
            ${feeMode === 'on_usage' ? ' — cobrada porque há lançamento/parcela nesta fatura. Se antecipar e zerar antes do fechamento, você fica isento.' : ' — cobrada mensalmente.'}
          </div>
          <button type="button" class="btn btn-sm" style="background:#d97706; color:#fff; border:none;" onclick="addCardMonthlyFeeForMonth('${card.id}', '${monthKey}')">+ Lançar Anuidade (${formatCurrency(feeVal)})</button>
        </div>`
      : (isFeeExempt
        ? `<div style="margin-bottom:12px; padding:8px 12px; border-radius:8px; border:1px solid rgba(16,185,129,0.35); background:rgba(16,185,129,0.08); color:var(--success); font-size:0.78rem; font-weight:600;">
            Fatura zerada neste mês — isento da anuidade por uso de ${formatCurrency(feeVal)}.
          </div>`
        : '');

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="color-swatch" style="background:${card.color}; width:12px; height:12px;"></span>
              <h3 style="font-size:1.1rem; font-weight:700;">${escapeHtml(card.name)}</h3>
            </div>
            <div class="text-xs text-muted" style="margin-top:4px;">Vencimento: ${String(card.dueDay || 15).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year} · ${statusText}</div>
          </div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <div style="text-align:right;">
              <div class="text-xs text-muted">Total da Fatura</div>
              <div class="val-expense" style="font-size:1.35rem;">${formatCurrency(total)}</div>
            </div>
            <button type="button" class="btn btn-sm btn-outline" onclick="openPayCardDebtModal('${card.id}')">Quitar Parcelas / Antecipar</button>
            ${pending > 0 ? `<button type="button" class="btn btn-sm btn-outline" style="color:var(--primary); border-color:var(--primary);" onclick="openSplitInvoiceModal('${card.id}', '${monthKey}', ${pending})">Parcelar Fatura</button>` : ''}
            ${pending > 0 ? `<button type="button" class="btn btn-success" onclick="openPayInvoiceModal('${card.id}', '${monthKey}', ${pending})">Pagar Fatura (${formatCurrency(pending)})</button>` : ''}
          </div>
        </div>
        ${feeBannerHtml}
        ${txs.length === 0 ? '<p class="text-muted text-xs">Nenhuma compra registrada nesta fatura.</p>' : `
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr><th>Status</th><th>Data</th><th>Descrição</th><th>Categoria</th><th class="text-right">Valor</th><th>Ações</th></tr>
              </thead>
              <tbody>
                ${txs.map(t => {
                  const cat = appState.categories.find(c => c.id === t.categoryId);
                  return `
                    <tr>
                      <td>${t.isPaid ? '<span class="status-label status-paid">Pago</span>' : '<span class="status-label status-pending">Pendente</span>'}</td>
                      <td class="tabular-nums">
                        <div>${formatDateBR(t.date)}</div>
                        ${t.purchaseDate && t.purchaseDate !== t.date ? `<div class="text-xs" style="color:#4f46e5;">Compra: ${formatDateBR(t.purchaseDate)}</div>` : ''}
                      </td>
                      <td><strong>${escapeHtml(t.description)}</strong>${t.installmentNumber ? ` <span class="text-xs text-muted">(${t.installmentNumber}/${t.installmentTotal})</span>` : ''}</td>
                      <td class="text-xs">${cat ? escapeHtml(cat.name) : '-'}</td>
                      <td class="text-right val-expense">${formatCurrency(t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t))}</td>
                      <td>
                        <button type="button" class="btn btn-sm btn-outline" onclick="openEditTxModal('${t.id}')">Editar</button>
                        <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="deleteTx('${t.id}')">×</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }).join('');
}

function addCardMonthlyFeeForMonth(cardId, monthKey) {
  const card = appState.accounts.find(a => a.id === cardId);
  if (!card) return;
  const feeVal = Number(card.monthlyFee) || 0;
  if (feeVal <= 0) return;

  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  const maxDay = new Date(year, monthIdx + 1, 0).getDate();
  const dueD = Math.min(Math.max(1, card.dueDay || 15), maxDay);
  const dueDateISO = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(dueD).padStart(2, '0')}`;

  const catFallback =
    appState.categories.find(c => c.type === 'expense' && (c.name.toLowerCase().includes('assinatura') || c.name.toLowerCase().includes('tarifa') || c.name.toLowerCase().includes('banco')))?.id ||
    appState.categories.find(c => c.type === 'expense')?.id ||
    appState.categories[0]?.id ||
    'cat-assinatura';

  appState.transactions.unshift({
    id: generateId(),
    type: 'expense',
    description: `Anuidade Mensal — ${card.name} (${formatMonthLabel(monthKey)})`,
    amount: feeVal,
    discount: 0, fine: 0, interest: 0, addition: 0,
    date: dueDateISO,
    accountId: card.id,
    categoryId: catFallback,
    paymentMethod: 'credit_card',
    isPaid: false,
    isCardFee: true,
    notes: card.monthlyFeeMode === 'fixed' ? 'Anuidade mensal fixa do cartão' : 'Anuidade mensal cobrada por uso da fatura'
  });

  persistState();
  renderCurrentView();
  showToast(`Anuidade de ${formatCurrency(feeVal)} lançada na fatura ${formatMonthLabel(monthKey)} de ${card.name}.`);
}

function prevInvoiceMonth() {
  currentInvoiceMonth.setMonth(currentInvoiceMonth.getMonth() - 1);
  renderInvoices();
}

function nextInvoiceMonth() {
  currentInvoiceMonth.setMonth(currentInvoiceMonth.getMonth() + 1);
  renderInvoices();
}

// ==========================================
// 11. FLUXO DE CAIXA
// ==========================================

function renderCashFlow() {
  const accSel = document.getElementById('cf-account-filter');
  const prevAcc = accSel.value || 'all';
  const bankAccs = appState.accounts.filter(a => !isCardAccount(a));
  accSel.innerHTML = '<option value="all">Todas as Contas Bancárias</option>' +
    bankAccs.map(a => `<option value="${a.id}" ${prevAcc === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('');

  const selectedAcc = accSel.value;
  const horizon = document.getElementById('cf-horizon-filter').value;
  const statusF = document.getElementById('cf-status-filter').value;

  const today = new Date();
  const curYM = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const m3 = new Date(today.getFullYear(), today.getMonth() + 3, 0);
  const m3ISO = `${m3.getFullYear()}-${String(m3.getMonth() + 1).padStart(2, '0')}-${String(m3.getDate()).padStart(2, '0')}`;
  const curY = String(today.getFullYear());

  let initialBalance = 0;
  bankAccs.forEach(a => {
    if (selectedAcc === 'all' || selectedAcc === a.id) initialBalance += (Number(a.balance) || 0);
  });

  const relevant = appState.transactions.filter(t => {
    if (statusF === 'paid' && !t.isPaid) return false;
    if (statusF === 'pending' && t.isPaid) return false;

    const effAccId = t.isPaid && t.paidAccountId ? t.paidAccountId : t.accountId;
    if (selectedAcc !== 'all' && effAccId !== selectedAcc) return false;

    const effDate = t.isPaid && t.paidDate ? t.paidDate : t.date;
    if (horizon === 'current_month' && !effDate.startsWith(curYM)) return false;
    if (horizon === 'next_3_months' && (effDate < `${curYM}-01` || effDate > m3ISO)) return false;
    if (horizon === 'current_year' && !effDate.startsWith(curY)) return false;
    return true;
  }).sort((a, b) => {
    const da = a.isPaid && a.paidDate ? a.paidDate : a.date;
    const db = b.isPaid && b.paidDate ? b.paidDate : b.date;
    return da.localeCompare(db);
  });

  let totalIn = 0, totalOut = 0, running = initialBalance;
  const chartSeries = [];
  const tbody = document.getElementById('cf-table-body');

  if (relevant.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">Sem movimentações para este fluxo de caixa.</td></tr>';
  } else {
    tbody.innerHTML = relevant.map(t => {
      const val = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
      if (t.type === 'income') {
        totalIn += val;
        running += val;
      } else {
        totalOut += val;
        running -= val;
      }
      const effDate = t.isPaid && t.paidDate ? t.paidDate : t.date;
      chartSeries.push({ date: effDate, balance: running });
      const acc = appState.accounts.find(a => a.id === (t.paidAccountId || t.accountId));
      return `
        <tr>
          <td class="tabular-nums">${formatDateBR(effDate)}</td>
          <td><strong>${escapeHtml(t.description)}</strong></td>
          <td class="text-xs">${acc ? escapeHtml(acc.name) : '-'}</td>
          <td>${t.isPaid ? '<span class="status-label status-paid">Realizado</span>' : '<span class="status-label status-pending">Previsto</span>'}</td>
          <td class="text-right val-income">${t.type === 'income' ? formatCurrency(val) : '-'}</td>
          <td class="text-right val-expense">${t.type === 'expense' ? formatCurrency(val) : '-'}</td>
          <td class="text-right tabular-nums" style="font-weight:700; color:${running >= 0 ? 'var(--text-main)' : 'var(--danger)'}">${formatCurrency(running)}</td>
        </tr>
      `;
    }).join('');
  }

  document.getElementById('cf-initial-balance').textContent = formatCurrency(initialBalance);
  document.getElementById('cf-total-in').textContent = formatCurrency(totalIn);
  document.getElementById('cf-total-out').textContent = formatCurrency(totalOut);
  const finEl = document.getElementById('cf-final-balance');
  finEl.textContent = formatCurrency(running);
  finEl.className = running >= 0 ? 'metric-value val-income' : 'metric-value val-expense';

  renderCashFlowChart('chart-cashflow-canvas', chartSeries);
}

// ==========================================
// 12. CATEGORIAS & RELATÓRIOS DRE
// ==========================================

function renderCategories() {
  const renderList = (list) => {
    if (list.length === 0) return '<p class="empty-state">Nenhuma categoria cadastrada.</p>';
    return list.map(cat => {
      const count = appState.transactions.filter(t => t.categoryId === cat.id).length;
      return `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border:1px solid var(--border-color); border-radius:var(--radius-md); margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="color-swatch" style="background:${cat.color}; width:12px; height:12px;"></span>
            <strong>${escapeHtml(cat.name)}</strong>
            <span class="text-xs text-muted">· ${count} lançamento(s)</span>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm btn-outline" onclick="openEditCategoryModal('${cat.id}')">Editar</button>
            <button type="button" class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="deleteCategory('${cat.id}')">×</button>
          </div>
        </div>
      `;
    }).join('');
  };

  document.getElementById('categories-expense-list').innerHTML = renderList(appState.categories.filter(c => c.type === 'expense'));
  document.getElementById('categories-income-list').innerHTML = renderList(appState.categories.filter(c => c.type === 'income'));
}

function renderReports() {
  const scope = document.getElementById('report-scope-select').value;
  const monthInput = document.getElementById('report-month-select');
  const yearInput = document.getElementById('report-year-select');
  monthInput.style.display = scope === 'month' ? 'block' : 'none';
  yearInput.style.display = scope === 'year' ? 'block' : 'none';

  const selMonth = monthInput.value || getTodayISO().substring(0, 7);
  const selYear = yearInput.value || String(new Date().getFullYear());

  const txs = appState.transactions.filter(t => {
    if (t.isTransfer || t.excludeFromDre) return false;
    const acc = appState.accounts.find(a => a.id === t.accountId);
    const effM = getTransactionEffectiveMonth(t, acc);
    return scope === 'month' ? effM === selMonth : effM.startsWith(selYear);
  });

  let totalIncome = 0, baseExpense = 0, totalDiscounts = 0, totalPenalties = 0, totalEffectiveExp = 0;
  const catExpenses = {};

  txs.forEach(t => {
    if (t.type === 'income') {
      totalIncome += t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
    } else {
      const base = Number(t.amount) || 0;
      const disc = Number(t.discount) || 0;
      const pen = (Number(t.fine) || 0) + (Number(t.interest) || 0) + (Number(t.addition) || 0);
      const eff = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);

      baseExpense += base;
      totalDiscounts += disc;
      totalPenalties += pen;
      totalEffectiveExp += eff;

      const cat = appState.categories.find(c => c.id === t.categoryId);
      const name = cat ? cat.name : 'Outros';
      const color = cat ? cat.color : '#94a3b8';
      if (!catExpenses[name]) catExpenses[name] = { value: 0, color };
      catExpenses[name].value += eff;
    }
  });

  const net = totalIncome - totalEffectiveExp;
  const rate = totalIncome > 0 ? Math.max(0, Math.round((net / totalIncome) * 100)) : 0;

  document.getElementById('report-dre-income').textContent = formatCurrency(totalIncome);
  document.getElementById('report-dre-expense').textContent = formatCurrency(totalEffectiveExp);
  document.getElementById('report-dre-adjustments').textContent = `Descontos: -${formatCurrency(totalDiscounts)} · Multas/Juros: +${formatCurrency(totalPenalties)}`;
  const netEl = document.getElementById('report-dre-net');
  netEl.textContent = formatCurrency(net);
  netEl.className = net >= 0 ? 'metric-value val-income' : 'metric-value val-expense';
  document.getElementById('report-dre-rate').textContent = `${rate}%`;

  document.getElementById('report-dre-lines').innerHTML = `
    <tr><td><strong>(+) Receitas Brutas</strong></td><td class="text-right val-income">${formatCurrency(totalIncome)}</td></tr>
    <tr><td><strong>(-) Despesas Originais</strong></td><td class="text-right tabular-nums">${formatCurrency(baseExpense)}</td></tr>
    <tr><td><strong>(+) Descontos Obtidos</strong></td><td class="text-right val-income">${formatCurrency(totalDiscounts)}</td></tr>
    <tr><td><strong>(-) Multas, Juros e Acréscimos</strong></td><td class="text-right val-expense">${formatCurrency(totalPenalties)}</td></tr>
    <tr style="background: var(--bg-subtle); font-weight:700;">
      <td>(=) Resultado Líquido do Período</td>
      <td class="text-right ${net >= 0 ? 'val-income' : 'val-expense'}">${formatCurrency(net)}</td>
    </tr>
  `;

  const tbody = document.getElementById('report-category-tbody');
  const entries = Object.entries(catExpenses).sort((a, b) => b[1].value - a[1].value);
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Sem despesas neste período.</td></tr>';
  } else {
    tbody.innerHTML = entries.map(([name, d]) => {
      const pct = totalEffectiveExp > 0 ? ((d.value / totalEffectiveExp) * 100).toFixed(1) : '0.0';
      return `
        <tr>
          <td><span style="display:inline-flex; align-items:center; gap:8px;"><span class="color-swatch" style="background:${d.color}"></span>${escapeHtml(name)}</span></td>
          <td class="text-right val-expense">${formatCurrency(d.value)}</td>
          <td class="text-right tabular-nums">${pct}%</td>
          <td><div class="progress-bar-container" style="margin:0;"><div class="progress-bar-fill" style="width:${pct}%; background:${d.color}"></div></div></td>
        </tr>
      `;
    }).join('');
  }
}

// ==========================================
// 13. BASE DE DADOS, CSV E BACKUP
// ==========================================

function renderDatabase() {
  document.getElementById('db-total-accounts').textContent = appState.accounts.length;
  document.getElementById('db-total-categories').textContent = appState.categories.length;
  document.getElementById('db-total-transactions').textContent = appState.transactions.length;
  const sizeKb = (new Blob([JSON.stringify(appState)]).size / 1024).toFixed(1);
  document.getElementById('db-storage-size').textContent = `${sizeKb} KB`;
  updateStorageBadge();
}

function exportFilteredCSV() {
  const txs = getFilteredTransactions();
  if (txs.length === 0) return showToast('Nenhum lançamento para exportar.');
  let csv = '\uFEFFVencimento;Data Pgto;Descrição;Tipo;Conta Origem;Conta Pagadora;Meio Pagamento;Categoria;Valor Base;Multa;Juros;Acréscimo;Desconto;Valor Final;Status;Parcela;Observações\n';
  txs.forEach(t => {
    const acc = appState.accounts.find(a => a.id === t.accountId);
    const paidAcc = appState.accounts.find(a => a.id === t.paidAccountId);
    const cat = appState.categories.find(c => c.id === t.categoryId);
    const finalV = t.isPaid ? getTxEffectivePaidAmount(t) : getTxFinalAmount(t);
    const tipoLabel = t.isTransfer ? 'Transferência' : (t.isLoan ? 'Empréstimo' : (t.type === 'income' ? 'Receita' : 'Despesa'));
    const methodLabel = getPaymentMethodLabel(t.paymentMethod, acc);
    csv += [
      formatDateBR(t.date),
      t.isPaid && t.paidDate ? formatDateBR(t.paidDate) : '',
      `"${(t.description || '').replace(/"/g, '""')}"`,
      tipoLabel,
      `"${acc ? acc.name : ''}"`,
      `"${paidAcc ? paidAcc.name : ''}"`,
      `"${methodLabel}"`,
      `"${cat ? cat.name : ''}"`,
      Number(t.amount || 0).toFixed(2).replace('.', ','),
      Number(t.fine || 0).toFixed(2).replace('.', ','),
      Number(t.interest || 0).toFixed(2).replace('.', ','),
      Number(t.addition || 0).toFixed(2).replace('.', ','),
      Number(t.discount || 0).toFixed(2).replace('.', ','),
      finalV.toFixed(2).replace('.', ','),
      t.isPaid ? 'Pago' : 'Pendente',
      t.installmentNumber ? `${t.installmentNumber}/${t.installmentTotal}` : (t.isEntry ? 'Entrada' : 'À vista'),
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ].join(';') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `controle-financeiro-${getTodayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('Planilha CSV exportada.');
}

function exportDatabaseBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `backup-financeiro-${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('Backup JSON baixado.');
}

function handleImportBackupFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.accounts || !parsed.categories || !parsed.transactions) {
        throw new Error('Estrutura de backup inválida.');
      }
      appState = parsed;
      await persistState();
      renderCurrentView();
      showToast('Backup restaurado com sucesso.');
    } catch (err) {
      showToast('Erro ao restaurar backup: ' + err.message);
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

async function loadSampleDemoData() {
  const ok = await showConfirmModal('Carregar Exemplos', 'Deseja adicionar lançamentos de demonstração aos seus dados atuais?');
  if (!ok) return;
  const demo = getDefaultState();
  const acc = appState.accounts[0]?.id;
  const cat = appState.categories[0]?.id;
  demo.transactions.forEach(t => {
    appState.transactions.push({ ...t, id: generateId(), accountId: acc || t.accountId, categoryId: cat || t.categoryId });
  });
  await persistState();
  renderCurrentView();
  showToast('Exemplos adicionados.');
}

async function resetToDefaultDatabase() {
  const ok = await showConfirmModal('Redefinir Base', 'Isso apagará todos os lançamentos atuais e restaurará as contas e categorias padrão. Continuar?');
  if (!ok) return;
  appState = getDefaultState();
  await persistState();
  renderCurrentView();
  showToast('Base restaurada para o padrão inicial.');
}

// ==========================================
// 14. MODAIS E FORMULÁRIOS
// ==========================================

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

let confirmResolver = null;
function showConfirmModal(title, message) {
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-message').textContent = message;
  openModal('modal-confirm');
  return new Promise(resolve => {
    confirmResolver = resolve;
  });
}

function resolveConfirmModal(result) {
  closeModal('modal-confirm');
  if (confirmResolver) {
    confirmResolver(result);
    confirmResolver = null;
  }
}

// --- Modal Transação ---
let editingTxId = null;
let txPaymentTouched = false;

function openNewTxModal(presetType = 'expense') {
  editingTxId = null;
  txPaymentTouched = false;
  const today = getTodayISO();
  txDueDateManual = false;
  document.getElementById('tx-modal-title').textContent = presetType === 'income' ? 'Nova Receita' : 'Nova Despesa';
  document.getElementById('tx-type').value = presetType;
  document.getElementById('tx-desc').value = '';
  document.getElementById('tx-amount').value = '';
  document.getElementById('tx-date').value = today;
  const purchaseEl = document.getElementById('tx-purchase-date');
  if (purchaseEl) purchaseEl.value = today;
  document.getElementById('tx-fine').value = '';
  document.getElementById('tx-interest').value = '';
  document.getElementById('tx-addition').value = '';
  document.getElementById('tx-discount').value = '';
  document.getElementById('tx-installments').value = '1';
  document.getElementById('tx-installment-mode').value = 'total';
  document.getElementById('tx-entry-amount').value = '';
  document.getElementById('tx-entry-date').value = today;
  document.getElementById('tx-entry-paid').checked = true;
  document.getElementById('tx-is-paid').checked = false;
  document.getElementById('tx-paid-date').value = today;
  document.getElementById('tx-notes').value = '';

  populateTxModalSelects();
  handleTxTypeChange();
  syncTxCardCycleUI(true);
  toggleTxPaidDetails();
  updateTxPreview();
  openModal('modal-transaction');
}

let txDueDateManual = false;

function openEditTxModal(id) {
  const t = appState.transactions.find(tx => tx.id === id);
  if (!t) return;
  editingTxId = id;
  txPaymentTouched = Boolean(t.paymentMethod);
  txDueDateManual = true;
  document.getElementById('tx-modal-title').textContent = 'Editar Lançamento';
  document.getElementById('tx-type').value = t.type;
  document.getElementById('tx-desc').value = t.description;
  document.getElementById('tx-amount').value = String(t.amount).replace('.', ',');
  document.getElementById('tx-date').value = t.date;
  const purchaseEl = document.getElementById('tx-purchase-date');
  if (purchaseEl) purchaseEl.value = t.purchaseDate || getTodayISO();
  document.getElementById('tx-fine').value = t.fine ? String(t.fine).replace('.', ',') : '';
  document.getElementById('tx-interest').value = t.interest ? String(t.interest).replace('.', ',') : '';
  document.getElementById('tx-addition').value = t.addition ? String(t.addition).replace('.', ',') : '';
  document.getElementById('tx-discount').value = t.discount ? String(t.discount).replace('.', ',') : '';
  document.getElementById('tx-installments').value = '1';
  document.getElementById('tx-installments-group').style.display = 'none';
  document.getElementById('tx-is-paid').checked = Boolean(t.isPaid);
  document.getElementById('tx-paid-date').value = t.paidDate || getTodayISO();
  document.getElementById('tx-notes').value = t.notes || '';

  populateTxModalSelects(t.accountId, t.categoryId, t.paidAccountId || t.accountId, t.paymentMethod);
  syncTxCardCycleUI(false);
  toggleTxPaidDetails();
  updateTxPreview();
  openModal('modal-transaction');
}

function populateTxModalSelects(selectedAccId, selectedCatId, selectedPaidAccId, selectedMethod) {
  const defaultAccId = selectedAccId || appState.accounts[0]?.id || '';
  document.getElementById('tx-account').innerHTML = buildGroupedAccountOptions(defaultAccId, false);
  document.getElementById('tx-entry-account').innerHTML = buildGroupedAccountOptions(defaultAccId, true);

  const originAcc = appState.accounts.find(a => a.id === defaultAccId);
  const bankFallback = appState.accounts.find(a => !isCardAccount(a))?.id || defaultAccId;
  const finalPaidId = selectedPaidAccId || (isCardAccount(originAcc) ? bankFallback : defaultAccId);
  document.getElementById('tx-paid-account').innerHTML = buildGroupedAccountOptions(finalPaidId, true);

  const pmEl = document.getElementById('tx-payment-method');
  if (pmEl) {
    pmEl.value = selectedMethod || getDefaultPaymentMethod(originAcc);
  }

  const currentType = document.getElementById('tx-type').value;
  const cats = appState.categories.filter(c => c.type === currentType);
  document.getElementById('tx-category').innerHTML = cats.map(c =>
    `<option value="${c.id}" ${selectedCatId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
  ).join('');
}

function syncTxCardCycleUI(autoRecalc) {
  const type = document.getElementById('tx-type').value;
  const accId = document.getElementById('tx-account').value;
  const acc = appState.accounts.find(a => a.id === accId);
  const isCardExp = type === 'expense' && isCardAccount(acc);

  const box = document.getElementById('tx-card-cycle-box');
  const dateLbl = document.getElementById('tx-date-label');
  const dateEl = document.getElementById('tx-date');
  const purchaseEl = document.getElementById('tx-purchase-date');
  const infoEl = document.getElementById('tx-card-cycle-info');
  const recalcBtn = document.getElementById('tx-recalc-due-btn');

  if (dateLbl) dateLbl.textContent = isCardExp ? 'Vencimento da Fatura' : 'Data de Vencimento';
  if (!box) return;

  if (!isCardExp) {
    box.style.display = 'none';
    if (autoRecalc && !editingTxId && !txDueDateManual && purchaseEl && purchaseEl.value) {
      dateEl.value = purchaseEl.value;
    }
    return;
  }

  box.style.display = 'block';
  const pDate = (purchaseEl && purchaseEl.value) || getTodayISO();
  const computed = getCardInvoiceDueDate(pDate, acc.closingDay || 10, acc.dueDay || 15);
  if (autoRecalc && !txDueDateManual && computed) {
    dateEl.value = computed;
  }
  const activeDue = dateEl.value || computed;
  if (recalcBtn) {
    recalcBtn.style.display = computed && activeDue !== computed ? 'inline-flex' : 'none';
    recalcBtn.textContent = `Recalcular (${formatDateBR(computed)})`;
  }
  if (infoEl) {
    infoEl.innerHTML = `<strong>${escapeHtml(acc.name)}</strong> (fecha dia ${acc.closingDay || 10} · vence dia ${acc.dueDay || 15}) → entra na fatura de <strong>${formatMonthLabel(activeDue.substring(0, 7))}</strong> (${formatDateBR(activeDue)}). Já desconta do limite hoje e só entra no caixa no vencimento.`;
  }
}

function handleTxPurchaseDateChange() {
  syncTxCardCycleUI(true);
  updateTxPreview();
}

function handleTxDueDateManualInput() {
  txDueDateManual = true;
  syncTxCardCycleUI(false);
  updateTxPreview();
}

function recalcTxCardDueDate() {
  txDueDateManual = false;
  syncTxCardCycleUI(true);
  updateTxPreview();
}

function handleTxAccountChange() {
  const accId = document.getElementById('tx-account').value;
  const acc = appState.accounts.find(a => a.id === accId);
  if (!txPaymentTouched) {
    const pmEl = document.getElementById('tx-payment-method');
    if (pmEl) pmEl.value = getDefaultPaymentMethod(acc);
  }
  syncTxCardCycleUI(true);
  updateTxPreview();
}

function handleTxTypeChange() {
  const type = document.getElementById('tx-type').value;
  const curAcc = document.getElementById('tx-account').value;
  populateTxModalSelects(curAcc || undefined);
  document.getElementById('tx-installments-group').style.display = !editingTxId ? 'block' : 'none';
  document.getElementById('tx-modal-title').textContent = editingTxId ? 'Editar Lançamento' : (type === 'income' ? 'Nova Receita' : 'Nova Despesa');
  syncTxCardCycleUI(true);
  updateTxPreview();
}

function toggleTxPaidDetails() {
  const checked = document.getElementById('tx-is-paid').checked;
  document.getElementById('tx-paid-details').style.display = checked ? 'block' : 'none';
  updateTxPaidAllVisibility();
}

function updateTxPaidAllVisibility() {
  const isPaid = document.getElementById('tx-is-paid').checked;
  const inst = Math.max(1, parseInt(document.getElementById('tx-installments').value, 10) || 1);
  const wrap = document.getElementById('tx-paid-all-wrap');
  const lbl = document.getElementById('tx-paid-all-label');
  if (wrap) {
    const show = !editingTxId && isPaid && inst > 1;
    wrap.style.display = show ? 'flex' : 'none';
    if (lbl && show) lbl.textContent = `Quitar todas as ${inst} parcelas agora usando essa conta`;
  }
}

function updateTxPreview() {
  const base = parseMoney(document.getElementById('tx-amount').value);
  const fine = parseMoney(document.getElementById('tx-fine').value);
  const interest = parseMoney(document.getElementById('tx-interest').value);
  const addition = parseMoney(document.getElementById('tx-addition').value);
  const discount = parseMoney(document.getElementById('tx-discount').value);
  const finalSingle = Math.max(0, base + fine + interest + addition - discount);

  document.getElementById('tx-final-preview').textContent = `Final: ${formatCurrency(finalSingle)}`;

  const inst = Math.max(1, parseInt(document.getElementById('tx-installments').value, 10) || 1);
  const mode = document.getElementById('tx-installment-mode').value;
  const entry = parseMoney(document.getElementById('tx-entry-amount').value);
  const baseDate = document.getElementById('tx-date').value;
  document.getElementById('tx-entry-extra').style.display = entry > 0 ? 'grid' : 'none';

  const summaryEl = document.getElementById('tx-installment-summary');
  if (inst > 1 || entry > 0) {
    let txt = '';
    if (mode === 'total') {
      const remaining = Math.max(0, finalSingle - entry);
      const perInst = remaining / inst;
      txt = entry > 0
        ? `Entrada de ${formatCurrency(entry)} + ${inst}x de ${formatCurrency(perInst)} = Total ${formatCurrency(entry + remaining)}`
        : `${inst}x de ${formatCurrency(perInst)} = Total ${formatCurrency(finalSingle)}`;
    } else {
      const total = entry + finalSingle * inst;
      txt = entry > 0
        ? `Entrada de ${formatCurrency(entry)} + ${inst}x de ${formatCurrency(finalSingle)} = Total ${formatCurrency(total)}`
        : `${inst}x de ${formatCurrency(finalSingle)} = Total ${formatCurrency(total)}`;
    }
    if (inst > 1 && baseDate) {
      txt += ` · 1ª: ${formatDateBR(baseDate)} → última: ${formatDateBR(addMonthsClampedISO(baseDate, inst - 1))}`;
    }
    summaryEl.textContent = txt;
  } else {
    summaryEl.textContent = '';
  }
  updateTxPaidAllVisibility();
}

function saveTransactionForm(e) {
  e.preventDefault();
  const type = document.getElementById('tx-type').value;
  const desc = document.getElementById('tx-desc').value.trim();
  const base = parseMoney(document.getElementById('tx-amount').value);
  const date = document.getElementById('tx-date').value;
  const accountId = document.getElementById('tx-account').value;
  const categoryId = document.getElementById('tx-category').value;
  const paymentMethod = document.getElementById('tx-payment-method')?.value || 'pix';
  const fine = parseMoney(document.getElementById('tx-fine').value);
  const interest = parseMoney(document.getElementById('tx-interest').value);
  const addition = parseMoney(document.getElementById('tx-addition').value);
  const discount = parseMoney(document.getElementById('tx-discount').value);
  const isPaid = document.getElementById('tx-is-paid').checked;
  const paidAll = document.getElementById('tx-paid-all')?.checked;
  const paidDate = document.getElementById('tx-paid-date').value || date;
  const paidAccountId = document.getElementById('tx-paid-account').value || accountId;
  const notes = document.getElementById('tx-notes').value.trim();

  if (!desc || base <= 0) return showToast('Preencha descrição e valor válido.');

  const originAcc = appState.accounts.find(a => a.id === accountId);
  const isCardExp = type === 'expense' && isCardAccount(originAcc);
  const rawPurchaseDate = document.getElementById('tx-purchase-date')?.value || '';

  if (editingTxId) {
    const idx = appState.transactions.findIndex(t => t.id === editingTxId);
    if (idx !== -1) {
      const updated = {
        ...appState.transactions[idx],
        type, description: desc, amount: base, fine, interest, addition, discount,
        date,
        purchaseDate: isCardExp && rawPurchaseDate ? rawPurchaseDate : appState.transactions[idx].purchaseDate,
        accountId, categoryId, paymentMethod, isPaid,
        paidDate: isPaid ? paidDate : undefined,
        paidAccountId: isPaid ? paidAccountId : undefined,
        paidAmount: isPaid ? Math.max(0, +(base + fine + interest + addition - discount).toFixed(2)) : undefined,
        notes
      };
      appState.transactions[idx] = updated;
    }
  } else {
    const inst = Math.max(1, parseInt(document.getElementById('tx-installments').value, 10) || 1);
    const mode = document.getElementById('tx-installment-mode').value;
    const entryAmt = parseMoney(document.getElementById('tx-entry-amount').value);
    const entryDate = document.getElementById('tx-entry-date').value || date;
    const entryAcc = document.getElementById('tx-entry-account').value || accountId;
    const entryPaid = document.getElementById('tx-entry-paid').checked;

    if (entryAmt > 0) {
      const eAccObj = appState.accounts.find(a => a.id === entryAcc);
      appState.transactions.push({
        id: generateId(),
        type, description: `${desc} (Entrada)`,
        amount: entryAmt, fine: 0, interest: 0, addition: 0, discount: 0,
        date: entryDate, accountId: entryAcc, categoryId,
        paymentMethod: getDefaultPaymentMethod(eAccObj),
        isPaid: entryPaid,
        paidDate: entryPaid ? entryDate : undefined,
        paidAmount: entryPaid ? entryAmt : undefined,
        paidAccountId: entryPaid ? entryAcc : undefined,
        isEntry: true,
        notes
      });
    }

    const totalNetSingle = Math.max(0, base + fine + interest + addition - discount);
    let perBase = base, perFine = fine, perInt = interest, perAdd = addition, perDisc = discount;
    if (mode === 'total' && inst > 1) {
      const remTotal = Math.max(0, totalNetSingle - entryAmt);
      perBase = +((remTotal / inst).toFixed(2));
      perFine = 0; perInt = 0; perAdd = 0; perDisc = 0;
    }

    const groupId = inst > 1 ? generateId() : undefined;

    for (let i = 1; i <= inst; i++) {
      const instDate = addMonthsClampedISO(date, i - 1);
      const paidFlag = isPaid ? (paidAll ? true : i === 1) : false;
      const finalAmt = Math.max(0, +(perBase + perFine + perInt + perAdd - perDisc).toFixed(2));

      appState.transactions.push({
        id: generateId(),
        type, description: desc,
        amount: perBase, fine: perFine, interest: perInt, addition: perAdd, discount: perDisc,
        date: instDate,
        purchaseDate: isCardExp && rawPurchaseDate ? rawPurchaseDate : undefined,
        accountId, categoryId, paymentMethod,
        isPaid: paidFlag,
        paidDate: paidFlag ? paidDate : undefined,
        paidAmount: paidFlag ? finalAmt : undefined,
        paidAccountId: paidFlag ? paidAccountId : undefined,
        installmentId: groupId,
        installmentNumber: inst > 1 ? i : undefined,
        installmentTotal: inst > 1 ? inst : undefined,
        notes
      });
    }
  }

  persistState();
  closeModal('modal-transaction');
  renderCurrentView();
  showToast(editingTxId ? 'Lançamento atualizado.' : 'Lançamento salvo.');
}

async function deleteTx(id) {
  const target = appState.transactions.find(t => t.id === id);
  const isPairedTransfer = Boolean(target && target.transferGroupId);
  const ok = await showConfirmModal(
    isPairedTransfer ? 'Excluir Transferência' : 'Excluir Lançamento',
    isPairedTransfer
      ? 'Esta movimentação faz parte de uma transferência entre contas. Deseja excluir a saída e a entrada vinculadas?'
      : 'Deseja realmente excluir este lançamento?'
  );
  if (!ok) return;
  if (isPairedTransfer) {
    appState.transactions = appState.transactions.filter(t => t.transferGroupId !== target.transferGroupId);
  } else {
    appState.transactions = appState.transactions.filter(t => t.id !== id);
  }
  persistState();
  renderCurrentView();
  showToast(isPairedTransfer ? 'Transferência excluída.' : 'Lançamento excluído.');
}

function reabrirTransacao(id) {
  const t = appState.transactions.find(tx => tx.id === id);
  if (!t) return;
  t.isPaid = false;
  t.paidDate = undefined;
  t.paidAmount = undefined;
  t.paidAccountId = undefined;
  persistState();
  renderCurrentView();
  showToast('Lançamento reaberto como pendente.');
}

// --- Modal Dar Baixa ---
let payingTx = null;
let baixaCardDueManual = false;

function openBaixaModal(id) {
  payingTx = appState.transactions.find(t => t.id === id);
  if (!payingTx) return;
  const today = getTodayISO();
  baixaCardDueManual = false;

  document.getElementById('baixa-desc').textContent = payingTx.description;
  document.getElementById('baixa-original-val').textContent = formatCurrency(payingTx.amount);
  document.getElementById('baixa-due-date').textContent = formatDateBR(payingTx.date);
  document.getElementById('baixa-discount').value = payingTx.discount ? String(payingTx.discount).replace('.', ',') : '';
  document.getElementById('baixa-fine').value = payingTx.fine ? String(payingTx.fine).replace('.', ',') : '';
  document.getElementById('baixa-interest').value = payingTx.interest ? String(payingTx.interest).replace('.', ',') : '';
  document.getElementById('baixa-addition').value = payingTx.addition ? String(payingTx.addition).replace('.', ',') : '';
  document.getElementById('baixa-paid-amount').value = String(getTxFinalAmount(payingTx)).replace('.', ',');
  document.getElementById('baixa-date').value = today;
  document.getElementById('baixa-remaining-date').value = payingTx.date;

  document.querySelector('input[name="baixa-type"][value="normal"]').checked = true;
  const origAcc = appState.accounts.find(a => a.id === payingTx.accountId);
  const bankFallback = appState.accounts.find(a => !isCardAccount(a))?.id || payingTx.accountId;
  const defaultPayAcc = payingTx.paidAccountId || (isCardAccount(origAcc) ? bankFallback : payingTx.accountId);
  document.getElementById('baixa-account').innerHTML = buildGroupedAccountOptions(defaultPayAcc, true);
  const defaultPayObj = appState.accounts.find(a => a.id === defaultPayAcc);
  const pmEl = document.getElementById('baixa-payment-method');
  if (pmEl) pmEl.value = (payingTx.paymentMethod && payingTx.paymentMethod !== 'credit_card') ? payingTx.paymentMethod : getDefaultPaymentMethod(defaultPayObj);

  updateBaixaCardInstallmentsOptions(1);
  handleBaixaModeChange();
  syncBaixaCardTransferUI(true);
  updateBaixaPontualidade();
  openModal('modal-baixa');
}

function updateBaixaCardInstallmentsOptions(preserveVal) {
  const sel = document.getElementById('baixa-card-installments');
  if (!sel) return;
  const cur = preserveVal || parseInt(sel.value, 10) || 1;
  const val = parseMoney(document.getElementById('baixa-paid-amount')?.value || '0');
  const opts = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  sel.innerHTML = opts.map(n => {
    const label = n === 1 ? '1x (À vista na fatura)' : `${n}x de ${formatCurrency(val / n)}`;
    return `<option value="${n}" ${cur === n ? 'selected' : ''}>${label}</option>`;
  }).join('');
}

function syncBaixaCardTransferUI(autoRecalc) {
  if (!payingTx) return;
  const payAccId = document.getElementById('baixa-account').value;
  const payAcc = appState.accounts.find(a => a.id === payAccId);
  const payingWithCard = payingTx.type === 'expense' && isCardAccount(payAcc);

  const grp = document.getElementById('baixa-card-transfer-group');
  const infoEl = document.getElementById('baixa-card-transfer-info');
  const dueEl = document.getElementById('baixa-card-due-date');
  const recalcBtn = document.getElementById('baixa-card-recalc-btn');
  const amtLbl = document.getElementById('baixa-paid-amount-label');
  const dtLbl = document.getElementById('baixa-date-label');
  const submitBtn = document.getElementById('baixa-submit-btn');

  if (amtLbl) amtLbl.textContent = payingWithCard ? 'Valor Passado no Cartão (R$)' : 'Valor Efetivamente Pago (R$)';
  if (dtLbl) dtLbl.textContent = payingWithCard ? 'Data em que passou no Cartão' : 'Data do Pagamento';
  if (submitBtn) {
    submitBtn.textContent = payingWithCard ? 'Lançar na Fatura do Cartão' : 'Confirmar Pagamento';
    submitBtn.className = payingWithCard ? 'btn btn-primary' : 'btn btn-success';
  }
  if (!grp) return;

  if (!payingWithCard) {
    grp.style.display = 'none';
    updateBaixaPontualidade();
    return;
  }

  grp.style.display = 'block';
  const pDate = document.getElementById('baixa-date').value || getTodayISO();
  const computed = getCardInvoiceDueDate(pDate, payAcc.closingDay || 10, payAcc.dueDay || 15);
  if (autoRecalc && !baixaCardDueManual && dueEl) {
    dueEl.value = computed;
  }
  const activeDue = (dueEl && dueEl.value) || computed;
  if (recalcBtn) {
    recalcBtn.style.display = computed && activeDue !== computed ? 'inline' : 'none';
    recalcBtn.textContent = `Auto (${formatDateBR(computed)})`;
  }
  if (infoEl) {
    infoEl.innerHTML = `<strong>Passar na Fatura do Cartão ${escapeHtml(payAcc.name)}</strong> (fecha dia ${payAcc.closingDay || 10} · vence dia ${payAcc.dueDay || 15}): esta conta será transferida para a fatura de <strong>${formatMonthLabel(activeDue.substring(0, 7))}</strong> (venc. <strong>${formatDateBR(activeDue)}</strong>), consumindo o limite do cartão sem debitar conta bancária hoje.`;
  }
  updateBaixaCardInstallmentsOptions();
  document.getElementById('baixa-pontualidade').textContent = '';
}

function handleBaixaAccountChange() {
  const payAccId = document.getElementById('baixa-account').value;
  const payAcc = appState.accounts.find(a => a.id === payAccId);
  const pmEl = document.getElementById('baixa-payment-method');
  if (pmEl) pmEl.value = getDefaultPaymentMethod(payAcc);
  baixaCardDueManual = false;
  syncBaixaCardTransferUI(true);
}

function handleBaixaDateChange() {
  syncBaixaCardTransferUI(true);
  updateBaixaPontualidade();
}

function handleBaixaCardDueManual() {
  baixaCardDueManual = true;
  syncBaixaCardTransferUI(false);
}

function recalcBaixaCardDue() {
  baixaCardDueManual = false;
  syncBaixaCardTransferUI(true);
}

function handleBaixaModeChange() {
  const mode = document.querySelector('input[name="baixa-type"]:checked').value;
  document.getElementById('baixa-adjust-group').style.display = mode === 'adjust' ? 'block' : 'none';
  document.getElementById('baixa-partial-group').style.display = mode === 'partial' ? 'block' : 'none';
  if (mode === 'adjust') recalcBaixaAmount();
}

function recalcBaixaAmount() {
  if (!payingTx) return;
  const base = Number(payingTx.amount) || 0;
  const disc = parseMoney(document.getElementById('baixa-discount').value);
  const fine = parseMoney(document.getElementById('baixa-fine').value);
  const intr = parseMoney(document.getElementById('baixa-interest').value);
  const add = parseMoney(document.getElementById('baixa-addition').value);
  const total = Math.max(0, +(base + fine + intr + add - disc).toFixed(2));
  document.getElementById('baixa-paid-amount').value = total.toFixed(2).replace('.', ',');
  updateBaixaCardInstallmentsOptions();
}

function updateBaixaPontualidade() {
  if (!payingTx) return;
  const payAccId = document.getElementById('baixa-account')?.value;
  const payAcc = appState.accounts.find(a => a.id === payAccId);
  if (payingTx.type === 'expense' && isCardAccount(payAcc)) {
    document.getElementById('baixa-pontualidade').textContent = '';
    return;
  }
  const pDate = document.getElementById('baixa-date').value;
  const info = getPunctualityInfo(payingTx.date, pDate);
  const el = document.getElementById('baixa-pontualidade');
  if (info) {
    el.innerHTML = `Pontualidade: <span class="${info.cls}">${info.text}</span>`;
  } else {
    el.textContent = '';
  }
}

function saveBaixaForm(e) {
  e.preventDefault();
  if (!payingTx) return;
  const mode = document.querySelector('input[name="baixa-type"]:checked').value;
  const paidVal = parseMoney(document.getElementById('baixa-paid-amount').value);
  const payDate = document.getElementById('baixa-date').value;
  const payAccId = document.getElementById('baixa-account').value;
  const payMethod = document.getElementById('baixa-payment-method')?.value || payingTx.paymentMethod || 'pix';

  if (paidVal <= 0) return showToast('Informe um valor pago válido.');

  const payAcc = appState.accounts.find(a => a.id === payAccId);
  const origFinal = getTxFinalAmount(payingTx);

  // ===== PASSAR CONTA NO CARTÃO DE CRÉDITO =====
  if (payingTx.type === 'expense' && isCardAccount(payAcc)) {
    const computedDue = getCardInvoiceDueDate(payDate || getTodayISO(), payAcc.closingDay || 10, payAcc.dueDay || 15);
    const targetDue = document.getElementById('baixa-card-due-date')?.value || computedDue || payingTx.date;
    const instCount = Math.max(1, Math.min(24, parseInt(document.getElementById('baixa-card-installments')?.value, 10) || 1));
    const transferTag = `Conta de ${formatDateBR(payingTx.date)} passada no cartão ${payAcc.name} em ${formatDateBR(payDate)}`;
    const combinedNotes = payingTx.notes
      ? (payingTx.notes.includes(transferTag) ? payingTx.notes : `${payingTx.notes} · ${transferTag}`)
      : transferTag;

    if (mode === 'partial' && paidVal < origFinal) {
      const remaining = +(origFinal - paidVal).toFixed(2);
      const remDate = document.getElementById('baixa-remaining-date').value || payingTx.date;
      appState.transactions.push({
        id: generateId(),
        type: payingTx.type,
        description: `${payingTx.description} (Restante)`,
        amount: remaining,
        discount: 0, fine: 0, interest: 0, addition: 0,
        date: remDate,
        accountId: payingTx.accountId,
        categoryId: payingTx.categoryId,
        paymentMethod: payingTx.paymentMethod,
        isPaid: false,
        notes: `Restante gerado após passar ${formatCurrency(paidVal)} no cartão ${payAcc.name}`
      });
    }

    if (instCount === 1) {
      if (mode === 'adjust') {
        payingTx.discount = parseMoney(document.getElementById('baixa-discount').value);
        payingTx.fine = parseMoney(document.getElementById('baixa-fine').value);
        payingTx.interest = parseMoney(document.getElementById('baixa-interest').value);
        payingTx.addition = parseMoney(document.getElementById('baixa-addition').value);
      } else if (mode === 'partial' || Math.abs(paidVal - origFinal) > 0.009) {
        payingTx.amount = paidVal;
        payingTx.discount = 0; payingTx.fine = 0; payingTx.interest = 0; payingTx.addition = 0;
      }
      payingTx.date = targetDue;
      payingTx.purchaseDate = payDate;
      payingTx.accountId = payAcc.id;
      payingTx.paymentMethod = 'credit_card';
      payingTx.isPaid = false;
      payingTx.paidDate = undefined;
      payingTx.paidAmount = undefined;
      payingTx.paidAccountId = undefined;
      payingTx.notes = combinedNotes;
      persistState();
      closeModal('modal-baixa');
      renderCurrentView();
      showToast(`Conta lançada na fatura de ${formatMonthLabel(targetDue.substring(0, 7))} do cartão ${payAcc.name} (venc. ${formatDateBR(targetDue)}).`);
      return;
    }

    const groupId = generateId();
    const baseDesc = payingTx.installmentNumber
      ? `${payingTx.description} (Parc. ${payingTx.installmentNumber}/${payingTx.installmentTotal})`
      : payingTx.description;
    const perInst = +(paidVal / instCount).toFixed(2);
    const lastInst = +(paidVal - perInst * (instCount - 1)).toFixed(2);

    payingTx.description = baseDesc;
    payingTx.amount = perInst;
    payingTx.discount = 0; payingTx.fine = 0; payingTx.interest = 0; payingTx.addition = 0;
    payingTx.date = targetDue;
    payingTx.purchaseDate = payDate;
    payingTx.accountId = payAcc.id;
    payingTx.paymentMethod = 'credit_card';
    payingTx.isPaid = false;
    payingTx.paidDate = undefined;
    payingTx.paidAmount = undefined;
    payingTx.paidAccountId = undefined;
    payingTx.installmentId = groupId;
    payingTx.installmentNumber = 1;
    payingTx.installmentTotal = instCount;
    payingTx.notes = combinedNotes;

    for (let i = 2; i <= instCount; i++) {
      appState.transactions.push({
        id: generateId(),
        type: payingTx.type,
        description: baseDesc,
        amount: i === instCount ? lastInst : perInst,
        discount: 0, fine: 0, interest: 0, addition: 0,
        date: addMonthsClampedISO(targetDue, i - 1),
        purchaseDate: payDate,
        accountId: payAcc.id,
        categoryId: payingTx.categoryId,
        paymentMethod: 'credit_card',
        isLoan: payingTx.isLoan,
        loanGroupId: payingTx.loanGroupId,
        isPaid: false,
        installmentId: groupId,
        installmentNumber: i,
        installmentTotal: instCount,
        notes: combinedNotes
      });
    }

    persistState();
    closeModal('modal-baixa');
    renderCurrentView();
    showToast(`Conta parcelada em ${instCount}x no cartão ${payAcc.name} (1ª fatura em ${formatDateBR(targetDue)}).`);
    return;
  }

  if (mode === 'adjust') {
    payingTx.discount = parseMoney(document.getElementById('baixa-discount').value);
    payingTx.fine = parseMoney(document.getElementById('baixa-fine').value);
    payingTx.interest = parseMoney(document.getElementById('baixa-interest').value);
    payingTx.addition = parseMoney(document.getElementById('baixa-addition').value);
    payingTx.isPaid = true;
    payingTx.paidDate = payDate;
    payingTx.paidAmount = paidVal;
    payingTx.paidAccountId = payAccId;
    payingTx.paymentMethod = payMethod;
  } else if (mode === 'partial' && paidVal < origFinal) {
    const remaining = +(origFinal - paidVal).toFixed(2);
    const remDate = document.getElementById('baixa-remaining-date').value || payingTx.date;
    payingTx.amount = paidVal;
    payingTx.discount = 0; payingTx.fine = 0; payingTx.interest = 0; payingTx.addition = 0;
    payingTx.isPaid = true;
    payingTx.paidDate = payDate;
    payingTx.paidAmount = paidVal;
    payingTx.paidAccountId = payAccId;
    payingTx.paymentMethod = payMethod;

    appState.transactions.push({
      id: generateId(),
      type: payingTx.type,
      description: `${payingTx.description} (Restante)`,
      amount: remaining,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date: remDate,
      accountId: payingTx.accountId,
      categoryId: payingTx.categoryId,
      paymentMethod: payMethod,
      isPaid: false,
      notes: `Saldo restante após baixa parcial de ${formatCurrency(paidVal)}`
    });
  } else {
    payingTx.isPaid = true;
    payingTx.paidDate = payDate;
    payingTx.paidAmount = paidVal;
    payingTx.paidAccountId = payAccId;
    payingTx.paymentMethod = payMethod;
  }

  persistState();
  closeModal('modal-baixa');
  renderCurrentView();
  showToast('Baixa registrada com sucesso.');
}

// --- Modal Conta ---
let editingAccId = null;
let accNameWasAuto = true;

function openNewAccountModal(presetType = 'checking') {
  editingAccId = null;
  accNameWasAuto = true;
  const isCredit = presetType === 'credit' || presetType === 'shopee';
  document.getElementById('acc-modal-title').textContent = isCredit ? 'Novo Cartão / Limite' : 'Nova Conta Bancária';
  document.getElementById('acc-bank').value = 'Itaú';
  document.getElementById('acc-name').value = '';
  document.getElementById('acc-type').value = presetType;
  document.getElementById('acc-color').value = '#ec7000';
  document.getElementById('acc-balance').value = '0';
  document.getElementById('acc-limit').value = '';
  document.getElementById('acc-closing').value = '10';
  document.getElementById('acc-due').value = '15';
  const feeModeEl = document.getElementById('acc-fee-mode');
  if (feeModeEl) feeModeEl.value = 'none';
  const feeAmtEl = document.getElementById('acc-monthly-fee');
  if (feeAmtEl) feeAmtEl.value = '';
  handleAccTypeChange();
  handleAccFeeModeChange();
  openModal('modal-account');
}

function openEditAccountModal(id) {
  const acc = appState.accounts.find(a => a.id === id);
  if (!acc) return;
  editingAccId = id;
  accNameWasAuto = false;
  document.getElementById('acc-modal-title').textContent = 'Editar Conta / Cartão';
  document.getElementById('acc-bank').value = acc.bank || 'Outro';
  document.getElementById('acc-name').value = acc.name;
  document.getElementById('acc-type').value = acc.type;
  document.getElementById('acc-color').value = acc.color || '#3b82f6';
  document.getElementById('acc-balance').value = acc.balance !== undefined ? acc.balance : '0';
  document.getElementById('acc-limit').value = acc.creditLimit !== undefined ? acc.creditLimit : '';
  document.getElementById('acc-closing').value = acc.closingDay || '10';
  document.getElementById('acc-due').value = acc.dueDay || '15';
  const feeModeEl = document.getElementById('acc-fee-mode');
  if (feeModeEl) feeModeEl.value = getCardMonthlyFeeMode(acc);
  const feeAmtEl = document.getElementById('acc-monthly-fee');
  if (feeAmtEl) feeAmtEl.value = acc.monthlyFee ? String(acc.monthlyFee).replace('.', ',') : '';
  handleAccTypeChange();
  handleAccFeeModeChange();
  openModal('modal-account');
}

function handleAccFeeModeChange() {
  const mode = document.getElementById('acc-fee-mode')?.value || 'none';
  const amtGrp = document.getElementById('acc-fee-amount-group');
  const hint = document.getElementById('acc-fee-hint');
  if (amtGrp) amtGrp.style.display = mode === 'none' ? 'none' : 'flex';
  if (hint) hint.style.display = mode === 'on_usage' ? 'block' : 'none';
}

function switchAccountCategoryPreset(catType) {
  const curType = document.getElementById('acc-type').value;
  const curIsCard = curType === 'credit' || curType === 'shopee';
  if (catType === 'credit' && !curIsCard) {
    document.getElementById('acc-type').value = 'credit';
  } else if (catType === 'checking' && curIsCard) {
    document.getElementById('acc-type').value = 'checking';
  }
  handleAccTypeChange();
}

function handleAccTypeChange() {
  const type = document.getElementById('acc-type').value;
  const isCredit = type === 'credit' || type === 'shopee';
  document.getElementById('acc-balance-group').style.display = isCredit ? 'none' : 'flex';
  document.getElementById('acc-credit-group').style.display = isCredit ? 'block' : 'none';
  const bankBtn = document.getElementById('acc-cat-bank-btn');
  const cardBtn = document.getElementById('acc-cat-card-btn');
  if (bankBtn) bankBtn.classList.toggle('active', !isCredit);
  if (cardBtn) cardBtn.classList.toggle('active', isCredit);
  if (!editingAccId) {
    document.getElementById('acc-modal-title').textContent = isCredit ? 'Novo Cartão / Limite' : 'Nova Conta Bancária';
  }
}

function handleBankSelectChange() {
  const bankName = document.getElementById('acc-bank').value;
  const found = COMMON_BANKS.find(b => b.name === bankName);
  if (found) {
    document.getElementById('acc-color').value = found.color;
    const nameIn = document.getElementById('acc-name');
    if (accNameWasAuto || !nameIn.value.trim()) {
      nameIn.value = found.name;
      accNameWasAuto = true;
    }
  }
}

function saveAccountForm(e) {
  e.preventDefault();
  const name = document.getElementById('acc-name').value.trim();
  const type = document.getElementById('acc-type').value;
  const bank = document.getElementById('acc-bank').value;
  const color = document.getElementById('acc-color').value;
  const isCredit = type === 'credit' || type === 'shopee';
  const balance = parseMoney(document.getElementById('acc-balance').value);
  const creditLimit = parseMoney(document.getElementById('acc-limit').value);
  const closingDay = parseInt(document.getElementById('acc-closing').value, 10) || 10;
  const dueDay = parseInt(document.getElementById('acc-due').value, 10) || 15;
  const rawFeeMode = document.getElementById('acc-fee-mode')?.value || 'none';
  const feeVal = rawFeeMode === 'none' ? 0 : parseMoney(document.getElementById('acc-monthly-fee')?.value || '0');

  if (!name) return showToast('Informe o nome da conta.');

  const payload = {
    name, type, bank, color,
    balance: isCredit ? undefined : balance,
    creditLimit: isCredit ? creditLimit : undefined,
    closingDay: isCredit ? closingDay : undefined,
    dueDay: isCredit ? dueDay : undefined,
    monthlyFeeMode: isCredit ? (feeVal > 0 ? rawFeeMode : 'none') : undefined,
    monthlyFee: isCredit && feeVal > 0 ? feeVal : undefined
  };

  if (editingAccId) {
    const idx = appState.accounts.findIndex(a => a.id === editingAccId);
    if (idx !== -1) appState.accounts[idx] = { ...appState.accounts[idx], ...payload };
  } else {
    appState.accounts.push({ id: generateId(), ...payload });
  }

  persistState();
  closeModal('modal-account');
  renderCurrentView();
  showToast('Conta salva.');
}

async function deleteAccount(id) {
  if (appState.accounts.length <= 1) return showToast('Mantenha pelo menos uma conta.');
  const ok = await showConfirmModal('Excluir Conta', 'Deseja remover esta conta/cartão?');
  if (!ok) return;
  appState.accounts = appState.accounts.filter(a => a.id !== id);
  persistState();
  renderCurrentView();
  showToast('Conta removida.');
}

// --- Modal Categoria ---
let editingCatId = null;

function openNewCategoryModal(presetType = 'expense') {
  editingCatId = null;
  document.getElementById('cat-modal-title').textContent = 'Nova Categoria';
  document.getElementById('cat-type').value = presetType;
  document.getElementById('cat-name').value = '';
  document.getElementById('cat-color').value = presetType === 'income' ? '#10b981' : '#ef4444';
  openModal('modal-category');
}

function openEditCategoryModal(id) {
  const cat = appState.categories.find(c => c.id === id);
  if (!cat) return;
  editingCatId = id;
  document.getElementById('cat-modal-title').textContent = 'Editar Categoria';
  document.getElementById('cat-type').value = cat.type;
  document.getElementById('cat-name').value = cat.name;
  document.getElementById('cat-color').value = cat.color;
  openModal('modal-category');
}

function saveCategoryForm(e) {
  e.preventDefault();
  const name = document.getElementById('cat-name').value.trim();
  const type = document.getElementById('cat-type').value;
  const color = document.getElementById('cat-color').value;
  if (!name) return showToast('Informe o nome da categoria.');

  if (editingCatId) {
    const idx = appState.categories.findIndex(c => c.id === editingCatId);
    if (idx !== -1) appState.categories[idx] = { ...appState.categories[idx], name, type, color };
  } else {
    appState.categories.push({ id: generateId(), name, type, color });
  }
  persistState();
  closeModal('modal-category');
  renderCurrentView();
  showToast('Categoria salva.');
}

async function deleteCategory(id) {
  if (appState.categories.length <= 1) return showToast('Mantenha pelo menos uma categoria.');
  const ok = await showConfirmModal('Excluir Categoria', 'Deseja excluir esta categoria?');
  if (!ok) return;
  appState.categories = appState.categories.filter(c => c.id !== id);
  persistState();
  renderCurrentView();
  showToast('Categoria removida.');
}

// --- Modal Pagar Fatura ---
let payingInvoiceCardId = null;
let payingInvoiceMonthKey = null;

function openPayInvoiceModal(cardId, monthKey, pendingAmount) {
  payingInvoiceCardId = cardId;
  payingInvoiceMonthKey = monthKey;
  const card = appState.accounts.find(a => a.id === cardId);
  document.getElementById('pay-invoice-card-name').textContent = card ? card.name : '';
  document.getElementById('pay-invoice-val').textContent = formatCurrency(pendingAmount);
  document.getElementById('pay-invoice-date').value = getTodayISO();

  const bankAccs = appState.accounts.filter(a => !isCardAccount(a));
  document.getElementById('pay-invoice-from-acc').innerHTML = bankAccs.map(a =>
    `<option value="${a.id}">${escapeHtml(a.name)} (Saldo: ${formatCurrency(calculateAccountCurrentBalance(a))})</option>`
  ).join('');
  const pmEl = document.getElementById('pay-invoice-method');
  if (pmEl) pmEl.value = 'pix';
  openModal('modal-pay-invoice');
}

function confirmPayInvoice(e) {
  e.preventDefault();
  const card = appState.accounts.find(a => a.id === payingInvoiceCardId);
  const payDate = document.getElementById('pay-invoice-date').value;
  const fromAccId = document.getElementById('pay-invoice-from-acc').value;
  const payMethod = document.getElementById('pay-invoice-method')?.value || 'pix';

  let count = 0;
  appState.transactions.forEach(t => {
    if (t.accountId === payingInvoiceCardId && t.type === 'expense' && !t.isPaid) {
      if (getTransactionEffectiveMonth(t, card) === payingInvoiceMonthKey) {
        t.isPaid = true;
        t.paidDate = payDate;
        t.paidAmount = getTxFinalAmount(t);
        t.paidAccountId = fromAccId;
        t.paymentMethod = payMethod;
        count++;
      }
    }
  });

  persistState();
  closeModal('modal-pay-invoice');
  renderCurrentView();
  showToast(`Fatura quitada! ${count} lançamento(s) pago(s).`);
}

// --- Modal Parcelar Fatura (Com ou Sem Entrada) ---
let splitInvCardId = null;
let splitInvMonthKey = null;
let splitInvPending = 0;
let splitHasEntry = false;

function openSplitInvoiceModal(cardId, monthKey, pendingAmount) {
  splitInvCardId = cardId;
  splitInvMonthKey = monthKey;
  splitInvPending = pendingAmount;
  const card = appState.accounts.find(a => a.id === cardId);
  if (!card) return;

  const [yStr, mStr] = monthKey.split('-');
  const nextD = new Date(parseInt(yStr, 10), parseInt(mStr, 10), card.dueDay || 15);
  const defNextDue = `${nextD.getFullYear()}-${String(nextD.getMonth() + 1).padStart(2, '0')}-${String(nextD.getDate()).padStart(2, '0')}`;

  document.getElementById('split-inv-title').textContent = `Parcelar Fatura — ${card.name}`;
  document.getElementById('split-inv-month-label').textContent = `Fatura de ${mStr}/${yStr}`;
  document.getElementById('split-inv-card-name').textContent = card.name;
  document.getElementById('split-inv-pending-val').textContent = formatCurrency(pendingAmount);

  const bankAccs = appState.accounts.filter(a => !isCardAccount(a));
  const defBankId = bankAccs[0]?.id || appState.accounts[0]?.id || '';
  document.getElementById('split-entry-acc').innerHTML = buildGroupedAccountOptions(defBankId, true);
  document.getElementById('split-target-acc').innerHTML = buildGroupedAccountOptions(card.id, false);

  document.getElementById('split-entry-amount').value = '';
  document.getElementById('split-entry-date').value = getTodayISO();
  document.getElementById('split-entry-method').value = 'pix';
  document.getElementById('split-entry-paid').checked = true;
  document.getElementById('split-installments').value = '4';
  document.getElementById('split-calc-mode').value = 'total';
  document.getElementById('split-extra-interest').value = '';
  document.getElementById('split-custom-inst').value = '';
  document.getElementById('split-first-due').value = defNextDue;
  document.getElementById('split-inst-method').value = 'credit_card';
  document.getElementById('split-notes').value = '';

  setSplitEntryMode(false);
  handleSplitCalcModeChange();
  updateSplitInvoicePreview();
  openModal('modal-split-invoice');
}

function setSplitEntryMode(withEntry) {
  splitHasEntry = Boolean(withEntry);
  document.getElementById('split-btn-no-entry').classList.toggle('active', !splitHasEntry);
  document.getElementById('split-btn-with-entry').classList.toggle('active', splitHasEntry);
  document.getElementById('split-no-entry-hint').style.display = splitHasEntry ? 'none' : 'block';
  document.getElementById('split-entry-fields').style.display = splitHasEntry ? 'block' : 'none';
  updateSplitInvoicePreview();
}

function handleSplitCalcModeChange() {
  const mode = document.getElementById('split-calc-mode').value;
  document.getElementById('split-interest-wrap').style.display = mode === 'total' ? 'flex' : 'none';
  document.getElementById('split-custom-inst-wrap').style.display = mode === 'installment' ? 'flex' : 'none';
  updateSplitInvoicePreview();
}

function updateSplitInvoicePreview() {
  const entryVal = splitHasEntry ? Math.max(0, parseMoney(document.getElementById('split-entry-amount').value)) : 0;
  const remainingBase = Math.max(0, +(splitInvPending - entryVal).toFixed(2));
  const instCount = Math.max(1, parseInt(document.getElementById('split-installments').value, 10) || 1);
  const mode = document.getElementById('split-calc-mode').value;
  const extraInt = Math.max(0, parseMoney(document.getElementById('split-extra-interest').value));
  const customInst = Math.max(0, parseMoney(document.getElementById('split-custom-inst').value));

  const perInst = mode === 'total'
    ? +((remainingBase + extraInt) / instCount).toFixed(2)
    : +customInst.toFixed(2);
  const totalAgr = +(entryVal + perInst * instCount).toFixed(2);
  const charges = +(totalAgr - splitInvPending).toFixed(2);

  const el = document.getElementById('split-preview-summary');
  if (el) {
    el.innerHTML = `${splitHasEntry && entryVal > 0 ? `Entrada ${formatCurrency(entryVal)} + ` : ''}${instCount}x de ${formatCurrency(perInst)} = Total ${formatCurrency(totalAgr)} · <span style="color:${charges > 0 ? 'var(--danger)' : 'var(--success)'}">Juros/Encargos: ${formatCurrency(charges)}</span>`;
  }
  const btn = document.getElementById('split-confirm-btn');
  if (btn) {
    btn.disabled = perInst <= 0 || (splitHasEntry && entryVal <= 0);
  }
}

function confirmSplitInvoice(e) {
  e.preventDefault();
  const card = appState.accounts.find(a => a.id === splitInvCardId);
  if (!card) return;

  const entryVal = splitHasEntry ? Math.max(0, parseMoney(document.getElementById('split-entry-amount').value)) : 0;
  if (splitHasEntry && entryVal <= 0) return showToast('Informe o valor da entrada.');
  const entryDate = document.getElementById('split-entry-date').value || getTodayISO();
  const entryMethod = document.getElementById('split-entry-method').value || 'pix';
  const entryAccId = document.getElementById('split-entry-acc').value;
  const entryPaid = document.getElementById('split-entry-paid').checked;

  const instCount = Math.max(1, parseInt(document.getElementById('split-installments').value, 10) || 1);
  const mode = document.getElementById('split-calc-mode').value;
  const extraInt = Math.max(0, parseMoney(document.getElementById('split-extra-interest').value));
  const customInst = Math.max(0, parseMoney(document.getElementById('split-custom-inst').value));
  const remainingBase = Math.max(0, +(splitInvPending - entryVal).toFixed(2));
  const perInst = mode === 'total'
    ? +((remainingBase + extraInt) / instCount).toFixed(2)
    : +customInst.toFixed(2);
  if (perInst <= 0) return showToast('Informe um valor válido para as parcelas.');

  const firstDue = document.getElementById('split-first-due').value || getTodayISO();
  const targetAccId = document.getElementById('split-target-acc').value || card.id;
  const instMethod = document.getElementById('split-inst-method').value || 'credit_card';
  const notes = document.getElementById('split-notes').value.trim();

  const monthLabel = formatMonthLabel(splitInvMonthKey).toUpperCase();
  const expCatId =
    appState.categories.find(c => c.type === 'expense' && c.name.toLowerCase().includes('parcela'))?.id ||
    appState.categories.find(c => c.type === 'expense')?.id ||
    appState.categories[0]?.id || '';
  const todayISO = getTodayISO();

  appState.transactions.forEach(t => {
    if (t.accountId === card.id && t.type === 'expense' && !t.isPaid && getTransactionEffectiveMonth(t, card) === splitInvMonthKey) {
      t.isPaid = true;
      t.paidDate = todayISO;
      t.paidAmount = 0;
      t.paidAccountId = card.id;
      t.excludeFromDre = true;
      t.notes = `${t.notes ? t.notes + ' · ' : ''}Fatura parcelada em ${instCount}x`;
    }
  });

  if (splitHasEntry && entryVal > 0) {
    appState.transactions.push({
      id: generateId(),
      type: 'expense',
      description: `Entrada Parcelamento Fatura ${card.name} (${monthLabel})`,
      amount: entryVal,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date: entryDate,
      accountId: entryAccId,
      categoryId: expCatId,
      paymentMethod: entryMethod,
      isPaid: entryPaid,
      paidDate: entryPaid ? entryDate : undefined,
      paidAmount: entryPaid ? entryVal : undefined,
      paidAccountId: entryPaid ? entryAccId : undefined,
      isEntry: true,
      notes: notes || `Entrada do parcelamento da fatura ${monthLabel}`
    });
  }

  const instGroupId = instCount > 1 ? generateId() : undefined;
  const [by, bm, bd] = firstDue.split('-').map(Number);
  for (let i = 1; i <= instCount; i++) {
    const dObj = new Date(by, bm - 1 + (i - 1), bd);
    const instDate = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
    appState.transactions.push({
      id: generateId(),
      type: 'expense',
      description: `Parcelamento Fatura ${card.name} (${monthLabel})`,
      amount: perInst,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date: instDate,
      accountId: targetAccId,
      categoryId: expCatId,
      paymentMethod: instMethod,
      isPaid: false,
      installmentId: instGroupId,
      installmentNumber: instCount > 1 ? i : undefined,
      installmentTotal: instCount > 1 ? instCount : undefined,
      notes: notes || `Ref. parcelamento da fatura ${monthLabel}`
    });
  }

  persistState();
  closeModal('modal-split-invoice');
  renderCurrentView();
  showToast(`Fatura parcelada em ${instCount}x${splitHasEntry && entryVal > 0 ? ' + entrada' : ''}.`);
}

// --- Modal Quitar Dívida / Parcelas do Cartão com Outra Conta ---
let payCardDebtItems = [];
let payCardDebtTargetCard = null;
let pcdAutoCancelFutureFees = true;

function openPayCardDebtModal(cardId) {
  const card = appState.accounts.find(a => a.id === cardId);
  if (!card) return;
  payCardDebtTargetCard = card;
  pcdAutoCancelFutureFees = true;
  document.getElementById('pcd-title').textContent = `Quitar Parcelas / Antecipar — ${card.name}`;
  document.getElementById('pcd-date').value = getTodayISO();
  document.getElementById('pcd-discount').value = '';

  const bankAcc = appState.accounts.find(a => !isCardAccount(a)) || appState.accounts[0];
  document.getElementById('pcd-from-acc').innerHTML = buildGroupedAccountOptions(bankAcc ? bankAcc.id : '', true);
  const pmEl = document.getElementById('pcd-method');
  if (pmEl) pmEl.value = 'pix';

  payCardDebtItems = appState.transactions
    .filter(t => t.accountId === card.id && t.type === 'expense' && !t.isPaid)
    .sort((a, b) => a.date.localeCompare(b.date));

  const currentYM = getTodayISO().substring(0, 7);
  const listEl = document.getElementById('pcd-items-list');
  const selAll = document.getElementById('pcd-select-all');
  document.getElementById('pcd-select-all-label').textContent = `Selecionar todas (${payCardDebtItems.length})`;

  if (payCardDebtItems.length === 0) {
    listEl.innerHTML = '<div style="padding:18px; text-align:center;" class="text-muted text-xs">Nenhuma dívida ou parcela pendente neste cartão.</div>';
    if (selAll) selAll.checked = false;
  } else {
    if (selAll) selAll.checked = true;
    listEl.innerHTML = payCardDebtItems.map(t => {
      const preChecked = !isCardFeeTransaction(t) || t.date.substring(0, 7) <= currentYM;
      return `
        <label style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--border-color); cursor:pointer; font-size:0.86rem;">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <input type="checkbox" class="pcd-item-chk" value="${t.id}" ${preChecked ? 'checked' : ''} onchange="updatePayCardDebtSummary()">
            <div>
              <strong>${escapeHtml(t.description)}${t.installmentNumber ? ` (${t.installmentNumber}/${t.installmentTotal})` : ''}</strong>
              <div class="text-xs text-muted tabular-nums">Venc: ${formatDateBR(t.date)}</div>
            </div>
          </div>
          <span class="val-expense tabular-nums" style="font-weight:700; margin-left:12px;">${formatCurrency(getTxFinalAmount(t))}</span>
        </label>
      `;
    }).join('');
  }

  updatePayCardDebtSummary();
  openModal('modal-pay-card-debt');
}

function toggleAllCardDebtItems() {
  const checked = document.getElementById('pcd-select-all').checked;
  document.querySelectorAll('.pcd-item-chk').forEach(chk => {
    chk.checked = checked;
  });
  updatePayCardDebtSummary();
}

function togglePcdAutoCancelFees(checked) {
  pcdAutoCancelFutureFees = Boolean(checked);
  updatePayCardDebtSummary();
}

function updatePayCardDebtSummary() {
  const chks = Array.from(document.querySelectorAll('.pcd-item-chk'));
  const selectedChks = chks.filter(c => c.checked);
  const selectedIds = new Set(selectedChks.map(c => c.value));

  const feeSim = payCardDebtTargetCard
    ? simulateCardAnticipationFeeSavings(payCardDebtTargetCard, payCardDebtItems, selectedIds)
    : { applies: false, cancelableFutureFeeIds: [] };
  const cancelFeeSet = new Set(pcdAutoCancelFutureFees ? feeSim.cancelableFutureFeeIds : []);

  const effectiveIds = Array.from(selectedIds).filter(id => !cancelFeeSet.has(id));
  const sum = payCardDebtItems
    .filter(t => effectiveIds.includes(t.id))
    .reduce((s, t) => s + getTxFinalAmount(t), 0);

  const disc = parseMoney(document.getElementById('pcd-discount').value);
  const finalPay = Math.max(0, +(sum - disc).toFixed(2));

  const simBox = document.getElementById('pcd-fee-sim-box');
  if (simBox) {
    if (feeSim.applies) {
      simBox.style.display = 'block';
      simBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; font-size:0.8rem; font-weight:700;">
          <span>Simulador de Economia de Anuidade (${formatCurrency(feeSim.feeAmount)}/mês por uso)</span>
          <span style="color:var(--success);" class="tabular-nums">Economia estimada: ${formatCurrency(feeSim.estimatedSavings)}</span>
        </div>
        <div class="text-xs" style="margin-top:5px; line-height:1.45;">
          ${feeSim.clearedFutureMonths.length > 0
            ? `Antecipando os itens marcados, você <strong>zera ${feeSim.clearedFutureMonths.length} fatura(s) futura(s)</strong> (${feeSim.clearedFutureMonths.map(formatMonthLabel).join(', ')}) e deixa de pagar <strong>${formatCurrency(feeSim.estimatedSavings)}</strong> em anuidades mensais.`
            : 'Para economizar anuidade, selecione <strong>todas as parcelas</strong> de um ou mais meses futuros para zerar a fatura daqueles meses.'}
        </div>
        ${feeSim.remainingFutureMonths.length > 0 ? `<div class="text-xs text-muted" style="margin-top:4px;">Ainda restam itens desmarcados em ${feeSim.remainingFutureMonths.length} mês(es) futuro(s) (${feeSim.remainingFutureMonths.map(formatMonthLabel).join(', ')}), que continuarão gerando anuidade.</div>` : ''}
        ${feeSim.cancelableFutureFeeIds.length > 0 ? `<label style="display:flex; align-items:center; gap:6px; margin-top:6px; font-size:0.78rem; font-weight:600; color:var(--success); cursor:pointer;"><input type="checkbox" ${pcdAutoCancelFutureFees ? 'checked' : ''} onchange="togglePcdAutoCancelFees(this.checked)"> Remover automaticamente ${feeSim.cancelableFutureFeeIds.length} anuidade(s) futura(s) já lançada(s) nos meses zerados</label>` : ''}
      `;
    } else {
      simBox.style.display = 'none';
    }
  }

  document.getElementById('pcd-selected-sum').textContent = `Selecionado: ${formatCurrency(sum)}`;
  document.getElementById('pcd-final-total').textContent = formatCurrency(finalPay);
  const btn = document.getElementById('pcd-submit-btn');
  if (btn) {
    btn.textContent = `Pagar ${effectiveIds.length} Item(ns)`;
    btn.disabled = effectiveIds.length === 0;
  }
  const selAll = document.getElementById('pcd-select-all');
  if (selAll && chks.length > 0) {
    selAll.checked = selectedChks.length === chks.length;
  }
}

function confirmPayCardDebt(e) {
  e.preventDefault();
  const checkedIds = Array.from(document.querySelectorAll('.pcd-item-chk:checked')).map(c => c.value);
  const feeSim = payCardDebtTargetCard
    ? simulateCardAnticipationFeeSavings(payCardDebtTargetCard, payCardDebtItems, new Set(checkedIds))
    : { cancelableFutureFeeIds: [] };
  const cancelFeeIds = pcdAutoCancelFutureFees ? feeSim.cancelableFutureFeeIds : [];
  const cancelSet = new Set(cancelFeeIds);
  const selectedIds = checkedIds.filter(id => !cancelSet.has(id));
  if (selectedIds.length === 0) return;

  const fromAccId = document.getElementById('pcd-from-acc').value;
  const payDate = document.getElementById('pcd-date').value || getTodayISO();
  const disc = parseMoney(document.getElementById('pcd-discount').value);
  const payMethod = document.getElementById('pcd-method')?.value || 'pix';

  applyBatchPayment(selectedIds, fromAccId, payDate, disc, payMethod);
  if (cancelFeeIds.length > 0) {
    appState.transactions = appState.transactions.filter(t => !cancelSet.has(t.id));
  }
  const acc = appState.accounts.find(a => a.id === fromAccId);
  persistState();
  closeModal('modal-pay-card-debt');
  renderCurrentView();
  const feeMsg = cancelFeeIds.length > 0 ? ` · ${cancelFeeIds.length} anuidade(s) futura(s) removida(s)!` : '';
  showToast(`${selectedIds.length} parcela(s) paga(s) usando saldo de ${acc ? acc.name : 'conta escolhida'}.${feeMsg}`);
}

// --- Modal Transferência entre Contas ---
function openTransferModal() {
  const bankAccs = appState.accounts.filter(a => !isCardAccount(a));
  const list = bankAccs.length > 0 ? bankAccs : appState.accounts;
  const fromOpts = list.map(a => `<option value="${a.id}">${escapeHtml(a.name)} (${formatCurrency(calculateAccountCurrentBalance(a))})</option>`).join('');
  document.getElementById('tr-from').innerHTML = fromOpts;
  document.getElementById('tr-to').innerHTML = fromOpts;
  if (list.length > 1) {
    document.getElementById('tr-to').value = list[1].id;
  }
  document.getElementById('tr-amount').value = '';
  document.getElementById('tr-method').value = 'pix';
  document.getElementById('tr-date').value = getTodayISO();
  document.getElementById('tr-done').checked = true;
  document.getElementById('tr-notes').value = '';
  openModal('modal-transfer');
}

function saveTransferForm(e) {
  e.preventDefault();
  const fromId = document.getElementById('tr-from').value;
  const toId = document.getElementById('tr-to').value;
  const val = parseMoney(document.getElementById('tr-amount').value);
  const method = document.getElementById('tr-method').value || 'pix';
  const date = document.getElementById('tr-date').value || getTodayISO();
  const isDone = document.getElementById('tr-done').checked;
  const notes = document.getElementById('tr-notes').value.trim();

  if (val <= 0) return showToast('Informe um valor válido maior que zero.');
  if (!fromId || !toId || fromId === toId) return showToast('Escolha contas de origem e destino diferentes.');

  const fromAcc = appState.accounts.find(a => a.id === fromId);
  const toAcc = appState.accounts.find(a => a.id === toId);
  const groupId = generateId();
  const expCatId = appState.categories.find(c => c.type === 'expense')?.id || appState.categories[0]?.id || '';
  const incCatId = appState.categories.find(c => c.type === 'income')?.id || appState.categories[0]?.id || '';
  const methodLabel = getPaymentMethodLabel(method);
  const noteText = notes ? `${notes} (${methodLabel})` : `Via ${methodLabel}`;

  appState.transactions.unshift(
    {
      id: generateId(),
      type: 'income',
      description: `Transferência de ${fromAcc ? fromAcc.name : 'Outra conta'}`,
      amount: val,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date,
      accountId: toId,
      categoryId: incCatId,
      paymentMethod: method,
      isPaid: isDone,
      paidDate: isDone ? date : undefined,
      paidAmount: isDone ? val : undefined,
      paidAccountId: isDone ? toId : undefined,
      isTransfer: true,
      transferGroupId: groupId,
      transferPeerAccountId: fromId,
      notes: noteText
    },
    {
      id: generateId(),
      type: 'expense',
      description: `Transferência para ${toAcc ? toAcc.name : 'Outra conta'}`,
      amount: val,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date,
      accountId: fromId,
      categoryId: expCatId,
      paymentMethod: method,
      isPaid: isDone,
      paidDate: isDone ? date : undefined,
      paidAmount: isDone ? val : undefined,
      paidAccountId: isDone ? fromId : undefined,
      isTransfer: true,
      transferGroupId: groupId,
      transferPeerAccountId: toId,
      notes: noteText
    }
  );

  persistState();
  closeModal('modal-transfer');
  renderCurrentView();
  showToast('Transferência entre contas registrada.');
}

// --- Modal Registrar Empréstimo ---
function openLoanModal() {
  const today = getTodayISO();
  const d = new Date();
  const nextD = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const nextDue = `${nextD.getFullYear()}-${String(nextD.getMonth() + 1).padStart(2, '0')}-${String(nextD.getDate()).padStart(2, '0')}`;

  const bankAccs = appState.accounts.filter(a => !isCardAccount(a));
  const inflowList = bankAccs.length > 0 ? bankAccs : appState.accounts;
  document.getElementById('loan-inflow-acc').innerHTML = inflowList.map(a =>
    `<option value="${a.id}">${escapeHtml(a.name)} (${formatCurrency(calculateAccountCurrentBalance(a))})</option>`
  ).join('');
  document.getElementById('loan-pay-acc').innerHTML = buildGroupedAccountOptions(appState.accounts[0]?.id || '', false);

  document.getElementById('loan-desc').value = '';
  document.getElementById('loan-received').value = '';
  document.getElementById('loan-register-inflow').checked = true;
  document.getElementById('loan-inflow-method').value = 'pix';
  document.getElementById('loan-inflow-date').value = today;
  document.getElementById('loan-inflow-paid').checked = true;
  document.getElementById('loan-exclude-dre').checked = true;
  document.getElementById('loan-pay-method').value = 'pix';
  document.getElementById('loan-installments').value = '6';
  document.getElementById('loan-mode').value = 'installment';
  document.getElementById('loan-pay-amount').value = '';
  document.getElementById('loan-first-due').value = nextDue;
  document.getElementById('loan-first-paid').checked = false;
  document.getElementById('loan-notes').value = '';

  toggleLoanInflow();
  updateLoanPreview();
  openModal('modal-loan');
}

function toggleLoanInflow() {
  const on = document.getElementById('loan-register-inflow').checked;
  document.getElementById('loan-inflow-details').style.display = on ? 'block' : 'none';
}

function updateLoanPreview() {
  const rec = parseMoney(document.getElementById('loan-received').value);
  const inst = Math.max(1, parseInt(document.getElementById('loan-installments').value, 10) || 1);
  const mode = document.getElementById('loan-mode').value;
  const raw = parseMoney(document.getElementById('loan-pay-amount').value);

  const lbl = document.getElementById('loan-amount-label');
  if (lbl) lbl.textContent = mode === 'installment' ? 'Valor Parcela (R$)' : 'Total a Pagar (R$)';

  const perInst = mode === 'installment' ? raw : +(raw / inst).toFixed(2);
  const totalPay = +(perInst * inst).toFixed(2);
  const diff = rec > 0 && totalPay > 0 ? +(totalPay - rec).toFixed(2) : 0;

  const el = document.getElementById('loan-preview-summary');
  if (el) {
    if (perInst > 0) {
      el.innerHTML = `${inst}x de ${formatCurrency(perInst)} = Total ${formatCurrency(totalPay)}` +
        (rec > 0 ? ` · <span style="color:${diff >= 0 ? 'var(--danger)' : 'var(--success)'}">Juros/Custo: ${formatCurrency(diff)}</span>` : '');
    } else {
      el.textContent = '';
    }
  }
}

function saveLoanForm(e) {
  e.preventDefault();
  const desc = document.getElementById('loan-desc').value.trim();
  const rec = parseMoney(document.getElementById('loan-received').value);
  const regInflow = document.getElementById('loan-register-inflow').checked;
  const inflowAccId = document.getElementById('loan-inflow-acc').value;
  const inflowMethod = document.getElementById('loan-inflow-method').value || 'pix';
  const inflowDate = document.getElementById('loan-inflow-date').value || getTodayISO();
  const inflowPaid = document.getElementById('loan-inflow-paid').checked;
  const excludeDre = document.getElementById('loan-exclude-dre').checked;

  const payAccId = document.getElementById('loan-pay-acc').value;
  const payMethod = document.getElementById('loan-pay-method').value || 'pix';
  const inst = Math.max(1, parseInt(document.getElementById('loan-installments').value, 10) || 1);
  const mode = document.getElementById('loan-mode').value;
  const raw = parseMoney(document.getElementById('loan-pay-amount').value);
  const firstDue = document.getElementById('loan-first-due').value || getTodayISO();
  const firstPaid = document.getElementById('loan-first-paid').checked;
  const notes = document.getElementById('loan-notes').value.trim();

  const perInst = mode === 'installment' ? raw : +(raw / inst).toFixed(2);
  if (!desc || perInst <= 0) return showToast('Informe a descrição e o valor das parcelas.');

  let expLoanCat = appState.categories.find(c => c.type === 'expense' && c.name.toLowerCase().includes('empréstimo'));
  if (!expLoanCat) {
    expLoanCat = { id: generateId(), name: 'Empréstimos & Acordos', color: '#dc2626', type: 'expense' };
    appState.categories.push(expLoanCat);
  }

  let incLoanCat = appState.categories.find(c => c.type === 'income' && c.name.toLowerCase().includes('empréstimo'));
  if (!incLoanCat && regInflow && rec > 0) {
    incLoanCat = { id: generateId(), name: 'Empréstimos Recebidos', color: '#0ea5e9', type: 'income' };
    appState.categories.push(incLoanCat);
  }

  const loanGroupId = generateId();
  let createdCount = 0;

  if (regInflow && rec > 0) {
    appState.transactions.unshift({
      id: generateId(),
      type: 'income',
      description: `${desc} (Valor Recebido)`,
      amount: rec,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date: inflowDate,
      accountId: inflowAccId,
      categoryId: incLoanCat ? incLoanCat.id : (appState.categories.find(c => c.type === 'income')?.id || ''),
      paymentMethod: inflowMethod,
      isPaid: inflowPaid,
      paidDate: inflowPaid ? inflowDate : undefined,
      paidAmount: inflowPaid ? rec : undefined,
      paidAccountId: inflowPaid ? inflowAccId : undefined,
      isLoan: true,
      loanGroupId,
      excludeFromDre: excludeDre,
      notes: notes || `Crédito contratado (${inst}x de ${formatCurrency(perInst)})`
    });
    createdCount++;
  }

  const instGroupId = inst > 1 ? generateId() : undefined;
  const [by, bm, bd] = firstDue.split('-').map(Number);
  const bankFallback = appState.accounts.find(a => !isCardAccount(a))?.id || payAccId;
  const payAccObj = appState.accounts.find(a => a.id === payAccId);
  const paySourceAcc = isCardAccount(payAccObj) ? bankFallback : payAccId;

  for (let i = 1; i <= inst; i++) {
    const dObj = new Date(by, bm - 1 + (i - 1), bd);
    const instDate = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(dObj.getDate()).padStart(2, '0')}`;
    const isThisPaid = firstPaid && i === 1;

    appState.transactions.push({
      id: generateId(),
      type: 'expense',
      description: desc,
      amount: perInst,
      discount: 0, fine: 0, interest: 0, addition: 0,
      date: instDate,
      accountId: payAccId,
      categoryId: expLoanCat.id,
      paymentMethod: payMethod,
      isPaid: isThisPaid,
      paidDate: isThisPaid ? instDate : undefined,
      paidAmount: isThisPaid ? perInst : undefined,
      paidAccountId: isThisPaid ? paySourceAcc : undefined,
      installmentId: instGroupId,
      installmentNumber: inst > 1 ? i : undefined,
      installmentTotal: inst > 1 ? inst : undefined,
      isLoan: true,
      loanGroupId,
      notes
    });
    createdCount++;
  }

  persistState();
  closeModal('modal-loan');
  renderCurrentView();
  showToast(`Empréstimo registrado (${createdCount} lançamento(s)).`);
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 250);
  }, 2800);
}

// ==========================================
// 15. INICIALIZAÇÃO
// ==========================================

window.addEventListener('DOMContentLoaded', async () => {
  try {
    const savedTheme = localStorage.getItem(LS_THEME_KEY);
    if (savedTheme) applyTheme(savedTheme);
  } catch (e) {}

  appState = await loadSavedState();
  if (appState.theme) applyTheme(appState.theme);
  updateStorageBadge();

  const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('topbar-current-date').textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

  const curYM = getTodayISO().substring(0, 7);
  const reportM = document.getElementById('report-month-select');
  if (reportM) reportM.value = curYM;
  const reportY = document.getElementById('report-year-select');
  if (reportY) reportY.value = String(new Date().getFullYear());
  const limM = document.getElementById('limits-month-select');
  if (limM) limM.value = curYM;
  const filterM = document.getElementById('filter-tx-month');
  if (filterM) filterM.value = curYM;

  navigateTo('dashboard');

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (currentView === 'dashboard' || currentView === 'cashflow') renderCurrentView();
    }, 200);
  });
});

// ==========================================
// 16. MODELO EXCEL (.XLSX) & IMPORTAÇÃO INTELIGENTE
// ==========================================

function normalizeImportText(val) {
  return String(val ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const EXCEL_ACCOUNT_ALIASES = [
  { tokens: ['nubanck', 'nubank', 'nu bank', 'nu'], canonical: 'Nubank', preferCard: true, color: '#820ad1', type: 'credit' },
  { tokens: ['ifinitipay', 'ifinitpay', 'infinitepay', 'infinite pay', 'infinit'], canonical: 'InfinitePay', preferCard: true, color: '#00d18f', type: 'credit' },
  { tokens: ['brasilcard', 'brasil card'], canonical: 'BrasilCard', preferCard: true, color: '#1e3a8a', type: 'credit' },
  { tokens: ['pic pay', 'picpay'], canonical: 'PicPay', preferCard: true, color: '#11c76f', type: 'credit' },
  { tokens: ['atacadao', 'atacadão'], canonical: 'Atacadão', preferCard: true, color: '#e31b23', type: 'credit' },
  { tokens: ['shopee'], canonical: 'Shopee', preferCard: true, color: '#ee4d2d', type: 'shopee' },
  { tokens: ['will', 'will bank'], canonical: 'Will', preferCard: true, color: '#eab308', type: 'credit' },
  { tokens: ['inter'], canonical: 'Inter', preferCard: true, color: '#ff7a00', type: 'credit' },
  { tokens: ['itau', 'itaú'], canonical: 'Itaú', preferCard: false, color: '#ec7000', type: 'checking' },
  { tokens: ['caixa', 'cef'], canonical: 'Caixa Econômica', preferCard: false, color: '#005ca9', type: 'checking' },
  { tokens: ['bradesco'], canonical: 'Bradesco', preferCard: false, color: '#cc092f', type: 'checking' },
  { tokens: ['santander'], canonical: 'Santander', preferCard: false, color: '#ea1d2c', type: 'checking' },
  { tokens: ['banco do brasil', 'bb'], canonical: 'Banco do Brasil', preferCard: false, color: '#003399', type: 'checking' },
  { tokens: ['c6', 'c6 bank'], canonical: 'C6 Bank', preferCard: true, color: '#18181b', type: 'credit' },
  { tokens: ['mercado pago', 'mercadopago'], canonical: 'Mercado Pago', preferCard: false, color: '#009ee3', type: 'checking' },
  { tokens: ['carteira', 'dinheiro'], canonical: 'Carteira / Dinheiro', preferCard: false, color: '#10b981', type: 'cash' },
  { tokens: ['mei'], canonical: 'MEI', preferCard: false, color: '#0284c7', type: 'checking' }
];

function isKnownBankOrCardLabelLocal(raw) {
  const norm = normalizeImportText(raw);
  if (!norm) return false;
  return EXCEL_ACCOUNT_ALIASES.some(alias =>
    alias.tokens.some(t => norm === t || norm.startsWith(t + ' ') || norm.endsWith(' ' + t))
  );
}

function matchAccountSmartLocal(raw, preferBankOverCard) {
  const trimmed = String(raw || '').trim();
  const norm = normalizeImportText(trimmed);
  if (!norm) return {};

  const exact = appState.accounts.find(a => normalizeImportText(a.name) === norm);
  if (exact) return { account: exact };

  let matchedCanonical = '';
  let aliasPreferCard = false;
  for (const alias of EXCEL_ACCOUNT_ALIASES) {
    if (alias.tokens.some(t => norm === t || norm.includes(t))) {
      matchedCanonical = normalizeImportText(alias.canonical);
      aliasPreferCard = alias.preferCard;
      break;
    }
  }

  const candidates = appState.accounts.filter(a => {
    const aName = normalizeImportText(a.name);
    const aBank = normalizeImportText(a.bank);
    if (aName.includes(norm) || norm.includes(aName)) return true;
    if (matchedCanonical && (aBank.includes(matchedCanonical) || aName.includes(matchedCanonical))) return true;
    if (norm === 'nu' && (aName === 'nu' || aBank === 'nubank')) return true;
    return false;
  });

  if (candidates.length > 0) {
    if (preferBankOverCard) {
      const bankFirst = candidates.find(a => !isCardAccount(a));
      if (bankFirst) return { account: bankFirst };
    } else if (aliasPreferCard || norm.includes('cartao') || norm.includes('credito')) {
      const cardFirst = candidates.find(a => isCardAccount(a));
      if (cardFirst) return { account: cardFirst };
    }
    return { account: candidates[0] };
  }

  return { unmatchedName: trimmed };
}

function parseExcelDateLocal(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 90000 && typeof XLSX !== 'undefined') {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const s = String(val).trim();
  if (!s) return '';
  const isoM = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoM) return `${isoM[1]}-${isoM[2].padStart(2, '0')}-${isoM[3].padStart(2, '0')}`;
  const brM = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (brM) {
    const day = brM[1].padStart(2, '0');
    const mon = brM[2].padStart(2, '0');
    let yr = brM[3];
    if (yr.length === 2) yr = (parseInt(yr, 10) >= 70 ? '19' : '20') + yr;
    if (parseInt(mon, 10) >= 1 && parseInt(mon, 10) <= 12 && parseInt(day, 10) >= 1 && parseInt(day, 10) <= 31) {
      return `${yr}-${mon}-${day}`;
    }
  }
  return '';
}

function parseExcelMoneyLocal(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : +val.toFixed(2);
  return parseMoney(String(val ?? ''));
}

function matchCategorySmartLocal(rawCat, desc, type) {
  const normCat = normalizeImportText(rawCat);
  if (normCat) {
    const exact = appState.categories.find(c => normalizeImportText(c.name) === normCat && c.type === type);
    if (exact) return exact;
    const partial = appState.categories.find(
      c => (normalizeImportText(c.name).includes(normCat) || normCat.includes(normalizeImportText(c.name))) && c.type === type
    );
    if (partial) return partial;
    const anyT = appState.categories.find(c => normalizeImportText(c.name).includes(normCat) || normCat.includes(normalizeImportText(c.name)));
    if (anyT) return anyT;
  }

  const d = normalizeImportText(desc);
  const typeCats = appState.categories.filter(c => c.type === type);
  const findKw = kws => typeCats.find(c => kws.some(k => normalizeImportText(c.name).includes(k)));

  if (type === 'income') {
    if (d.includes('emprestimo')) return findKw(['emprestimo']);
    if (d.includes('salario') || d.includes('pagamento')) return findKw(['salario']);
    return typeCats[0] || appState.categories[0];
  }
  if (d.includes('emprestimo') || d.includes('acordo')) return findKw(['emprestimo']) || typeCats[0];
  if (d.includes('aluguel') || d.includes('condominio') || d.includes('energia') || d.includes('luz') || d.includes('agua')) return findKw(['moradia']) || typeCats[0];
  if (d.includes('mercado') || d.includes('supermercado') || d.includes('atacadao') || d.includes('ifood')) return findKw(['alimenta', 'mercado']) || typeCats[0];
  if (d.includes('netflix') || d.includes('internet') || d.includes('telefone') || d.includes('sublima')) return findKw(['assinatura', 'internet']) || typeCats[0];
  if (d.includes('oculos') || d.includes('oculo') || d.includes('farmacia') || d.includes('medico')) return findKw(['saude', 'farmacia']) || typeCats[0];
  if (d.includes('uber') || d.includes('combustivel') || d.includes('gasolina')) return findKw(['transporte']) || typeCats[0];
  return findKw(['compra', 'parcela']) || typeCats[0] || appState.categories[0];
}

function matchPaymentMethodLocal(rawMethod, originAcc, paidAcc, isPaid) {
  const norm = normalizeImportText(rawMethod);
  if (norm) {
    if (norm.includes('pix')) return 'pix';
    if (norm.includes('credito') || norm.includes('credit')) return 'credit_card';
    if (norm.includes('debito aut') || norm.includes('automatico')) return 'auto_debit';
    if (norm.includes('debito') || norm.includes('debit')) return 'debit_card';
    if (norm.includes('ted') || norm.includes('doc') || norm.includes('transfer')) return 'bank_transfer';
    if (norm.includes('boleto')) return 'boleto';
    if (norm.includes('dinheiro') || norm.includes('especie')) return 'cash';
    const byExact = PAYMENT_METHODS.find(m => normalizeImportText(m.label) === norm || m.value === norm);
    if (byExact) return byExact.value;
  }
  if (isPaid && paidAcc && !isCardAccount(paidAcc)) {
    return paidAcc.type === 'cash' ? 'cash' : 'pix';
  }
  return getDefaultPaymentMethod(originAcc);
}

function downloadExcelTemplate() {
  if (typeof XLSX === 'undefined') {
    return showToast('Biblioteca Excel não carregada.');
  }
  const wb = XLSX.utils.book_new();
  const headers = [
    'Tipo', 'Descrição', 'Vencimento', 'Valor Base', 'Desconto', 'Multa', 'Juros',
    'Acréscimo', 'Valor Pago', 'Status', 'Data Pagamento', 'Conta / Cartão Origem',
    'Conta Pagadora', 'Meio de Pagamento', 'Categoria', 'Parcela', 'Observações'
  ];

  const mainBank = appState.accounts.find(a => !isCardAccount(a))?.name || 'ITAU Salário';
  const card1 = appState.accounts.find(a => isCardAccount(a))?.name || 'NU';
  const card2 = appState.accounts.find(a => a.type === 'shopee')?.name || 'SHOPEE';
  const expCat1 = appState.categories.find(c => c.type === 'expense' && normalizeImportText(c.name).includes('moradia'))?.name || 'Moradia & Contas Fixas';
  const expCat2 = appState.categories.find(c => c.type === 'expense' && normalizeImportText(c.name).includes('compra'))?.name || 'Compras & Parcelamentos';
  const loanCat = appState.categories.find(c => c.type === 'expense' && normalizeImportText(c.name).includes('emprestimo'))?.name || 'Empréstimos & Acordos';
  const salCat = appState.categories.find(c => c.type === 'income')?.name || 'Salário';

  const exampleRows = [
    ['Despesa', 'Aluguel Mensal', '05/01/2026', 700.0, 0, 0, 0, 0, 700.0, 'Pago', '05/01/2026', mainBank, mainBank, 'PIX', expCat1, 'À vista', 'Exemplo de conta fixa paga'],
    ['Despesa', 'Fatura / Compra Cartão', '10/01/2026', 361.87, 87.79, 0, 0, 0, 274.08, 'Pago', '02/01/2026', card1, mainBank, 'PIX', expCat2, 'À vista', 'Exemplo pago antes com desconto usando saldo de outro banco'],
    ['Despesa', 'Empréstimo Shopee', '10/02/2027', 278.42, 0, 0, 0, 0, '', 'Pendente', '', card2, '', 'PIX', loanCat, '1/6', 'Exemplo de parcela futura pendente'],
    ['Receita', 'Salário Mensal', '05/01/2026', 3800.0, 0, 0, 0, 0, 3800.0, 'Pago', '05/01/2026', mainBank, mainBank, 'Transferência (TED/DOC)', salCat, 'À vista', 'Exemplo de receita recebida']
  ];

  const wsMain = XLSX.utils.aoa_to_sheet([headers, ...exampleRows]);
  wsMain['!cols'] = [
    { wch: 11 }, { wch: 28 }, { wch: 13 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
    { wch: 11 }, { wch: 12 }, { wch: 11 }, { wch: 15 }, { wch: 22 }, { wch: 20 }, { wch: 22 },
    { wch: 24 }, { wch: 10 }, { wch: 36 }
  ];

  const refRows = [
    ['GUIA RÁPIDO DE IMPORTAÇÃO — CONTROLE FINANCEIRO AVANÇADO'],
    [''],
    ['1. Preencha ou cole seus lançamentos na aba "Lancamentos".'],
    ['2. Você também pode subir sua planilha antiga direto (LOCAL, VENCIMENTO, VALOR, VALORPAGO, STATUS, DATA PAGAMENTO, banco, MOTIVO).'],
    ['3. Se "Valor Pago" for menor que "Valor Base", o desconto é calculado automaticamente.'],
    [''],
    ['SUAS CONTAS E CARTÕES CADASTRADOS', 'TIPO', 'BANCO'],
    ...appState.accounts.map(a => [a.name, isCardAccount(a) ? 'Cartão / Limite' : 'Conta Bancária / Carteira', a.bank]),
    [''],
    ['SUAS CATEGORIAS CADASTRADAS', 'TIPO', ''],
    ...appState.categories.map(c => [c.name, c.type === 'income' ? 'Receita' : 'Despesa', '']),
    [''],
    ['MEIOS DE PAGAMENTO ACEITOS', '', ''],
    ...PAYMENT_METHODS.map(pm => [pm.label, '', ''])
  ];
  const wsRef = XLSX.utils.aoa_to_sheet(refRows);
  wsRef['!cols'] = [{ wch: 38 }, { wch: 24 }, { wch: 20 }];

  XLSX.utils.book_append_sheet(wb, wsMain, 'Lancamentos');
  XLSX.utils.book_append_sheet(wb, wsRef, 'Contas e Categorias (Ref)');
  XLSX.writeFile(wb, `modelo-controle-financeiro-${getTodayISO()}.xlsx`);
  showToast('Planilha modelo (.xlsx) baixada.');
}

const XL_MAPPING_DEFS = [
  { key: 'localCol', label: 'LOCAL (Planilha atual)' },
  { key: 'descCol', label: 'Descrição / MOTIVO' },
  { key: 'dateCol', label: 'Vencimento / Data' },
  { key: 'amountCol', label: 'Valor / Valor Base' },
  { key: 'paidAmountCol', label: 'Valor Pago (VALORPAGO)' },
  { key: 'statusCol', label: 'Status' },
  { key: 'paidDateCol', label: 'Data Pagamento' },
  { key: 'accountCol', label: 'Conta / Cartão Origem' },
  { key: 'paidAccountCol', label: 'Conta Pagadora / banco' },
  { key: 'paymentMethodCol', label: 'Meio de Pagamento' },
  { key: 'categoryCol', label: 'Categoria' },
  { key: 'typeCol', label: 'Tipo' },
  { key: 'installmentCol', label: 'Parcela' },
  { key: 'discountCol', label: 'Desconto' },
  { key: 'fineCol', label: 'Multa' },
  { key: 'interestCol', label: 'Juros' },
  { key: 'additionCol', label: 'Acréscimo' },
  { key: 'notesCol', label: 'Observações' }
];

let xlWorkbookState = null;
let xlCurrentSheet = '';
let xlHeaderRowIdx = 0;
let xlHeaders = [];
let xlMapping = null;
let xlPreviewRows = [];
let xlDeselectedSet = new Set();

function openExcelImportModal() {
  xlWorkbookState = null;
  xlPreviewRows = [];
  xlDeselectedSet = new Set();
  document.getElementById('xl-file-name').textContent = '';
  document.getElementById('xl-file-btn-label').textContent = 'Selecionar Planilha (.xlsx, .xls, .csv)';
  document.getElementById('xl-empty-hint').style.display = 'block';
  document.getElementById('xl-preview-area').style.display = 'none';
  document.getElementById('xl-mapping-box').style.display = 'none';
  document.getElementById('xl-confirm-btn').disabled = true;
  document.getElementById('xl-confirm-btn').textContent = 'Importar 0 Lançamento(s)';
  document.getElementById('xl-default-acc').innerHTML = buildGroupedAccountOptions(appState.accounts[0]?.id || '', false);
  openModal('modal-excel-import');
}

function toggleExcelMappingBox() {
  const box = document.getElementById('xl-mapping-box');
  const open = box.style.display === 'none';
  box.style.display = open ? 'block' : 'none';
}

async function handleExcelFileSelected(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (typeof XLSX === 'undefined') {
    showToast('Biblioteca Excel não disponível.');
    return;
  }
  try {
    let wb;
    if (file.name.toLowerCase().endsWith('.csv')) {
      const txt = await file.text();
      wb = XLSX.read(txt, { type: 'string', raw: true });
    } else {
      const buf = await file.arrayBuffer();
      wb = XLSX.read(buf, { type: 'array', cellDates: false });
    }
    const sheets = {};
    wb.SheetNames.forEach(n => {
      sheets[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true });
    });
    xlWorkbookState = { fileName: file.name, sheetNames: wb.SheetNames, sheets };
    document.getElementById('xl-file-name').textContent = `Arquivo: ${file.name}`;
    document.getElementById('xl-file-btn-label').textContent = 'Trocar Arquivo';

    const preferred = wb.SheetNames.find(n => {
      const low = n.toLowerCase();
      return low.includes('lancamento') || low.includes('pagamento');
    }) || wb.SheetNames[0];

    const sheetSel = document.getElementById('xl-sheet-select');
    sheetSel.innerHTML = wb.SheetNames.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    sheetSel.value = preferred;

    document.getElementById('xl-empty-hint').style.display = 'none';
    document.getElementById('xl-preview-area').style.display = 'block';
    loadExcelSheetData(preferred);
  } catch (err) {
    showToast('Erro ao ler planilha: ' + err.message);
  }
  event.target.value = '';
}

function switchExcelSheet() {
  const sheetName = document.getElementById('xl-sheet-select').value;
  loadExcelSheetData(sheetName);
}

function loadExcelSheetData(sheetName) {
  xlCurrentSheet = sheetName;
  xlDeselectedSet = new Set();
  const rows = xlWorkbookState.sheets[sheetName] || [];

  const kws = ['local', 'vencimento', 'valor', 'valorpago', 'valor pago', 'valor base', 'status', 'data pagamento', 'banco', 'motivo', 'descricao', 'tipo', 'categoria', 'parcela', 'meio', 'conta', 'desconto', 'multa', 'juros'];
  let bestIdx = 0, bestScore = -1;
  for (let r = 0; r < Math.min(rows.length, 20); r++) {
    const row = rows[r] || [];
    let score = 0;
    row.forEach(c => {
      const nc = normalizeImportText(c);
      if (nc && kws.some(k => nc === k || nc.includes(k))) score++;
    });
    if (score > bestScore) { bestScore = score; bestIdx = r; }
  }

  xlHeaderRowIdx = bestIdx;
  xlHeaders = (rows[bestIdx] || []).map((h, i) => String(h ?? '').trim() || `Coluna ${i + 1}`);

  const findCol = matchers => {
    for (const m of matchers) {
      const idx = xlHeaders.findIndex(h => normalizeImportText(h) === m);
      if (idx !== -1) return idx;
    }
    for (const m of matchers) {
      const idx = xlHeaders.findIndex(h => normalizeImportText(h).includes(m));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  xlMapping = {
    typeCol: findCol(['tipo', 'tipo de lancamento']),
    descCol: findCol(['descricao', 'motivo', 'historico', 'titulo']),
    localCol: findCol(['local']),
    dateCol: findCol(['vencimento', 'data vencimento', 'data']),
    amountCol: findCol(['valor base', 'valor base (r$)', 'valor original', 'valor']),
    discountCol: findCol(['desconto', 'desconto (r$)']),
    fineCol: findCol(['multa', 'multa (r$)']),
    interestCol: findCol(['juros', 'juros (r$)']),
    additionCol: findCol(['acrescimo', 'acrescimo (r$)']),
    paidAmountCol: findCol(['valorpago', 'valor pago', 'valor pago (r$)', 'valor final', 'pago r$']),
    statusCol: findCol(['status', 'situacao']),
    paidDateCol: findCol(['data pagamento', 'data pgto', 'pgto', 'pagamento em']),
    accountCol: findCol(['conta / cartao origem', 'conta origem', 'cartao origem', 'conta / cartao', 'cartao']),
    paidAccountCol: findCol(['conta pagadora', 'banco', 'pago via', 'conta de pagamento']),
    paymentMethodCol: findCol(['meio de pagamento', 'meio pagamento', 'forma pagamento', 'forma de pagamento']),
    categoryCol: findCol(['categoria']),
    installmentCol: findCol(['parcela', 'parcelas']),
    notesCol: findCol(['observacoes', 'observacao', 'obs', 'notas'])
  };
  if (xlMapping.amountCol === xlMapping.paidAmountCol && xlMapping.amountCol !== -1) {
    xlMapping.paidAmountCol = -1;
  }

  document.getElementById('xl-mapping-title').textContent = `Mapeamento de Colunas (Cabeçalho na linha #${xlHeaderRowIdx + 1})`;
  document.getElementById('xl-mapping-fields').innerHTML = XL_MAPPING_DEFS.map(f => `
    <div class="form-group">
      <label class="form-label" style="font-size:0.72rem;">${f.label}</label>
      <select class="form-control" style="padding:5px 8px; font-size:0.78rem;" onchange="xlMapping['${f.key}'] = parseInt(this.value, 10); rebuildExcelPreview();">
        <option value="-1" ${xlMapping[f.key] === -1 ? 'selected' : ''}>(Não usar)</option>
        ${xlHeaders.map((h, i) => `<option value="${i}" ${xlMapping[f.key] === i ? 'selected' : ''}>${escapeHtml(h)}</option>`).join('')}
      </select>
    </div>
  `).join('');

  rebuildExcelPreview();
}

function rebuildExcelPreview() {
  if (!xlWorkbookState || !xlMapping) return;
  const rows = xlWorkbookState.sheets[xlCurrentSheet] || [];
  const defaultAccId = document.getElementById('xl-default-acc').value;
  const fallbackAcc = appState.accounts.find(a => a.id === defaultAccId) || appState.accounts[0];
  const todayISO = getTodayISO();
  const getCell = (row, idx) => (idx >= 0 && idx < row.length ? row[idx] : '');

  const parsed = [];
  let skipped = 0;
  const missingSet = new Set();

  for (let i = xlHeaderRowIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every(c => String(c ?? '').trim() === '')) continue;

    const rawLocal = String(getCell(row, xlMapping.localCol) ?? '').trim();
    const rawDesc = String(getCell(row, xlMapping.descCol) ?? '').trim();
    const parsedDate = parseExcelDateLocal(getCell(row, xlMapping.dateCol));
    const rawAmount = parseExcelMoneyLocal(getCell(row, xlMapping.amountCol));
    const rawPaidAmt = parseExcelMoneyLocal(getCell(row, xlMapping.paidAmountCol));
    const rawStatus = String(getCell(row, xlMapping.statusCol) ?? '').trim();
    const rawNotes = String(getCell(row, xlMapping.notesCol) ?? '').trim();

    const normStatus = normalizeImportText(rawStatus);
    if (rawStatus.includes('%') || (!parsedDate && !rawLocal && !rawDesc)) { skipped++; continue; }
    if (!rawLocal && !rawDesc && rawAmount <= 0 && rawPaidAmt <= 0) { skipped++; continue; }
    if (normalizeImportText(rawLocal) === 'total' || normalizeImportText(rawDesc) === 'total') { skipped++; continue; }

    const rawType = normalizeImportText(getCell(row, xlMapping.typeCol));
    let txType = 'expense';
    let isLoan = false;
    if (rawType.includes('receita') || rawType.includes('entrada') || rawType.includes('income')) txType = 'income';
    else if (rawType.includes('emprestimo')) isLoan = true;

    const rawAccCol = String(getCell(row, xlMapping.accountCol) ?? '').trim();
    const rawPaidAccCol = String(getCell(row, xlMapping.paidAccountCol) ?? '').trim();

    let originAcc = null;
    let missingAccName = null;
    let finalDesc = rawDesc;
    let finalNotes = rawNotes;

    if (rawAccCol) {
      const m = matchAccountSmartLocal(rawAccCol, txType === 'income');
      originAcc = m.account;
      missingAccName = m.unmatchedName;
      if (!finalDesc) finalDesc = rawLocal || rawAccCol;
    } else if (rawLocal) {
      const lm = matchAccountSmartLocal(rawLocal, false);
      const looksLikeBank = Boolean(lm.account) || isKnownBankOrCardLabelLocal(rawLocal);
      if (looksLikeBank) {
        originAcc = lm.account;
        missingAccName = lm.unmatchedName;
        finalDesc = rawDesc || `Fatura / Compra ${rawLocal}`;
      } else {
        finalDesc = rawLocal;
        if (rawDesc && normalizeImportText(rawDesc) !== normalizeImportText(rawLocal)) {
          finalNotes = finalNotes ? `${rawDesc} · ${finalNotes}` : rawDesc;
        }
        if (rawPaidAccCol) {
          const bm = matchAccountSmartLocal(rawPaidAccCol, true);
          originAcc = bm.account;
          missingAccName = bm.unmatchedName;
        }
      }
    }

    if (!originAcc && !missingAccName) originAcc = fallbackAcc;
    if (missingAccName) missingSet.add(missingAccName);

    const paidDateISO = parseExcelDateLocal(getCell(row, xlMapping.paidDateCol));
    let isPaid = false;
    if (['pago', 'paga', 'paid', 'quitado', 'recebido', 'sim', 'ok', 'realizado'].some(w => normStatus.includes(w))) isPaid = true;
    else if (['pendente', 'aberto', 'nao', 'não', 'previsto'].some(w => normStatus.includes(w))) isPaid = false;
    else if (paidDateISO || rawPaidAmt > 0) isPaid = true;

    let paidAcc = null;
    let missingPaidAccName = null;
    if (rawPaidAccCol) {
      const mp = matchAccountSmartLocal(rawPaidAccCol, true);
      paidAcc = mp.account;
      missingPaidAccName = mp.unmatchedName;
      if (missingPaidAccName) missingSet.add(missingPaidAccName);
    }

    const baseAmount = rawAmount > 0 ? rawAmount : rawPaidAmt;
    const fine = Math.max(0, parseExcelMoneyLocal(getCell(row, xlMapping.fineCol)));
    const interest = Math.max(0, parseExcelMoneyLocal(getCell(row, xlMapping.interestCol)));
    let addition = Math.max(0, parseExcelMoneyLocal(getCell(row, xlMapping.additionCol)));
    let discount = Math.max(0, parseExcelMoneyLocal(getCell(row, xlMapping.discountCol)));

    const hasExplicitAdj = fine > 0 || interest > 0 || addition > 0 || discount > 0;
    if (!hasExplicitAdj && isPaid && rawAmount > 0 && rawPaidAmt > 0) {
      if (rawPaidAmt < rawAmount) discount = +(rawAmount - rawPaidAmt).toFixed(2);
      else if (rawPaidAmt > rawAmount) addition = +(rawPaidAmt - rawAmount).toFixed(2);
    }
    if (baseAmount <= 0 && !finalDesc) { skipped++; continue; }

    const effectiveFinal = Math.max(0, +(baseAmount + fine + interest + addition - discount).toFixed(2));
    const finalPaidAmount = isPaid ? (rawPaidAmt > 0 ? rawPaidAmt : effectiveFinal) : undefined;
    if (normalizeImportText(finalDesc).includes('emprestimo') || normalizeImportText(finalNotes).includes('emprestimo')) isLoan = true;

    const rawCat = String(getCell(row, xlMapping.categoryCol) ?? '').trim();
    const matchedCat = matchCategorySmartLocal(rawCat, `${finalDesc} ${finalNotes}`, txType);
    const rawMethod = String(getCell(row, xlMapping.paymentMethodCol) ?? '').trim();
    const paymentMethod = matchPaymentMethodLocal(rawMethod, originAcc, paidAcc, isPaid);

    const rawParcela = normalizeImportText(getCell(row, xlMapping.installmentCol));
    let instNum, instTotal, isEntry;
    if (rawParcela.includes('entrada')) isEntry = true;
    else {
      const mp = rawParcela.match(/(\d+)\s*\/\s*(\d+)/) || finalDesc.match(/(?:^|\s|\()(\d{1,2})\s*\/\s*(\d{1,2})(?:\)|$|\s)/);
      if (mp) {
        const n = parseInt(mp[1], 10), tot = parseInt(mp[2], 10);
        if (n >= 1 && tot >= n && tot <= 120) { instNum = n; instTotal = tot; }
      }
    }

    const effDate = parsedDate || paidDateISO || todayISO;
    parsed.push({
      rowIndex: i + 1,
      selected: baseAmount > 0 && !xlDeselectedSet.has(i + 1),
      type: txType,
      description: finalDesc || 'Lançamento Importado',
      date: effDate,
      amount: baseAmount,
      discount, fine, interest, addition,
      isPaid,
      paidDate: isPaid ? (paidDateISO || effDate) : undefined,
      paidAmount: finalPaidAmount,
      accountId: originAcc?.id || '',
      accountLabel: originAcc?.name || missingAccName || fallbackAcc?.name || 'Não definida',
      missingAccountName: missingAccName,
      paidAccountId: paidAcc?.id,
      paidAccountLabel: paidAcc?.name || missingPaidAccName,
      missingPaidAccountName: missingPaidAccName,
      paymentMethod,
      categoryId: matchedCat?.id || appState.categories[0]?.id || '',
      categoryLabel: matchedCat?.name || 'Geral',
      installmentNumber: instNum,
      installmentTotal: instTotal,
      isEntry,
      isLoan,
      notes: finalNotes || undefined
    });
  }

  xlPreviewRows = parsed;
  const missingArr = Array.from(missingSet);
  const missingBox = document.getElementById('xl-missing-box');
  if (missingArr.length > 0) {
    missingBox.style.display = 'block';
    document.getElementById('xl-missing-list').textContent = missingArr.join(', ');
  } else {
    missingBox.style.display = 'none';
  }
  document.getElementById('xl-stat-skipped').textContent = skipped;
  renderExcelPreviewTable();
}

function toggleExcelPreviewRow(rowIndex) {
  if (xlDeselectedSet.has(rowIndex)) xlDeselectedSet.delete(rowIndex);
  else xlDeselectedSet.add(rowIndex);
  const row = xlPreviewRows.find(r => r.rowIndex === rowIndex);
  if (row) row.selected = !xlDeselectedSet.has(rowIndex);
  renderExcelPreviewTable();
}

function renderExcelPreviewTable() {
  const selected = xlPreviewRows.filter(r => r.selected);
  let paidCount = 0, pendCount = 0, totalVal = 0;
  selected.forEach(it => {
    if (it.isPaid) paidCount++; else pendCount++;
    totalVal += Math.max(0, it.amount + it.fine + it.interest + it.addition - it.discount);
  });

  document.getElementById('xl-stat-count').textContent = selected.length;
  document.getElementById('xl-stat-status').innerHTML = `<span style="color:var(--success)">${paidCount}</span> / <span style="color:#d97706">${pendCount}</span>`;
  document.getElementById('xl-stat-total').textContent = formatCurrency(totalVal);
  document.getElementById('xl-preview-showing').textContent = `Mostrando ${Math.min(xlPreviewRows.length, 150)} de ${xlPreviewRows.length} linha(s)`;

  const btn = document.getElementById('xl-confirm-btn');
  btn.disabled = selected.length === 0;
  btn.textContent = `Importar ${selected.length} Lançamento(s)`;

  const tbody = document.getElementById('xl-preview-tbody');
  if (xlPreviewRows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Nenhuma linha válida encontrada nesta aba.</td></tr>';
    return;
  }

  tbody.innerHTML = xlPreviewRows.slice(0, 150).map(row => {
    const eff = Math.max(0, row.amount + row.fine + row.interest + row.addition - row.discount);
    return `
      <tr style="${!row.selected ? 'opacity:0.45;' : ''}">
        <td><input type="checkbox" ${row.selected ? 'checked' : ''} onchange="toggleExcelPreviewRow(${row.rowIndex})"></td>
        <td><span class="status-label ${row.isPaid ? 'status-paid' : 'status-pending'}">${row.isPaid ? 'Pago' : 'Pendente'}</span></td>
        <td class="tabular-nums text-xs">
          <div>${formatDateBR(row.date)}</div>
          ${row.isPaid && row.paidDate ? `<div class="text-muted">Pg: ${formatDateBR(row.paidDate)}</div>` : ''}
        </td>
        <td class="text-xs">
          <strong>${escapeHtml(row.description)}${row.installmentNumber ? ` · ${row.installmentNumber}/${row.installmentTotal}` : ''}</strong>
          ${row.notes ? `<div class="text-muted">${escapeHtml(row.notes)}</div>` : ''}
        </td>
        <td class="text-xs">${escapeHtml(row.accountLabel)}</td>
        <td class="text-xs text-muted">
          <div>${escapeHtml(getPaymentMethodLabel(row.paymentMethod))}</div>
          ${row.paidAccountLabel && row.paidAccountLabel !== row.accountLabel ? `<div>Via: ${escapeHtml(row.paidAccountLabel)}</div>` : ''}
        </td>
        <td class="text-xs">${escapeHtml(row.categoryLabel)}</td>
        <td class="text-right tabular-nums ${row.type === 'income' ? 'val-income' : 'val-expense'}">
          ${row.type === 'income' ? '+' : '-'} ${formatCurrency(row.isPaid && row.paidAmount ? row.paidAmount : eff)}
          ${row.discount > 0 ? `<div class="text-xs" style="color:var(--success)">Desc -${formatCurrency(row.discount)}</div>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

async function confirmExcelImport() {
  const selected = xlPreviewRows.filter(r => r.selected);
  if (selected.length === 0) return;
  const createMissing = document.getElementById('xl-create-missing').checked;
  const replaceExisting = document.getElementById('xl-replace-existing').checked;
  const defaultAccId = document.getElementById('xl-default-acc').value || appState.accounts[0]?.id || '';

  const createdMap = new Map();
  const newAccounts = [];

  const resolveAcc = (existingId, missingName) => {
    if (existingId) return existingId;
    if (missingName && createMissing) {
      const key = normalizeImportText(missingName);
      if (createdMap.has(key)) return createdMap.get(key).id;
      const alias = EXCEL_ACCOUNT_ALIASES.find(a => a.tokens.some(t => key === t || key.includes(t)));
      const acc = {
        id: generateId(),
        name: missingName.length <= 12 ? missingName.toUpperCase() : (alias ? alias.canonical : missingName),
        bank: alias ? alias.canonical : 'Outro',
        type: alias ? alias.type : 'checking',
        color: alias ? alias.color : '#3b82f6',
        balance: alias && alias.preferCard ? undefined : 0,
        creditLimit: alias && alias.preferCard ? 1000 : undefined,
        closingDay: alias && alias.preferCard ? 10 : undefined,
        dueDay: alias && alias.preferCard ? 15 : undefined
      };
      createdMap.set(key, acc);
      newAccounts.push(acc);
      return acc.id;
    }
    return defaultAccId;
  };

  const importedTxs = selected.map(it => {
    const accId = resolveAcc(it.accountId, it.missingAccountName);
    const paidAccId = it.isPaid ? resolveAcc(it.paidAccountId || accId, it.missingPaidAccountName) : undefined;
    return {
      id: generateId(),
      type: it.type,
      description: it.description,
      amount: it.amount,
      discount: it.discount,
      fine: it.fine,
      interest: it.interest,
      addition: it.addition,
      date: it.date,
      accountId: accId,
      categoryId: it.categoryId,
      paymentMethod: it.paymentMethod,
      isPaid: it.isPaid,
      paidDate: it.isPaid ? it.paidDate : undefined,
      paidAmount: it.isPaid ? it.paidAmount : undefined,
      paidAccountId: paidAccId,
      installmentNumber: it.installmentNumber,
      installmentTotal: it.installmentTotal,
      isEntry: it.isEntry,
      isLoan: it.isLoan,
      notes: it.notes
    };
  });

  if (newAccounts.length > 0) {
    appState.accounts = [...appState.accounts, ...newAccounts];
  }
  appState.transactions = replaceExisting ? importedTxs : [...importedTxs, ...appState.transactions];

  await persistState();
  closeModal('modal-excel-import');
  renderCurrentView();
  showToast(`${importedTxs.length} lançamento(s) importado(s)${newAccounts.length > 0 ? ` e ${newAccounts.length} conta(s) criada(s)` : ''}.`);
}

