/**
 * ============================================================================
 * CONTROLE FINANCEIRO AVANÇADO - SERVIDOR & BANCO DE DADOS LOCAL
 * ============================================================================
 * 100% Local e Offline - Zero dependências externas (Node.js puro).
 * Armazena contas, categorias e lançamentos no arquivo "banco_de_dados.json".
 * ============================================================================
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 3333;
const DIR = __dirname;
const DB_FILE = path.join(DIR, 'banco_de_dados.json');
const BACKUP_FILE = path.join(DIR, 'banco_de_dados.backup.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function getDefaultData() {
  return {
    versao: 4,
    atualizadoEm: new Date().toISOString(),
    theme: 'light',
    accounts: [],
    categories: [],
    transactions: [],
    investments: [],
    investmentOrders: [],
    investmentDividends: [],
    financingPlans: [],
    financialGoals: []
  };
}

function lerBancoCompleto() {
  if (!fs.existsSync(DB_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[DB] Erro ao ler banco, tentando backup...', err);
    if (fs.existsSync(BACKUP_FILE)) {
      try {
        return JSON.parse(fs.readFileSync(BACKUP_FILE, 'utf-8'));
      } catch (e) {}
    }
    return getDefaultData();
  }
}

function salvarBancoCompleto(dados) {
  if (fs.existsSync(DB_FILE)) {
    try {
      fs.copyFileSync(DB_FILE, BACKUP_FILE);
    } catch (e) {}
  }

  const payload = {
    versao: 4,
    atualizadoEm: new Date().toISOString(),
    theme: dados.theme || 'light',
    accounts: Array.isArray(dados.accounts) ? dados.accounts : [],
    categories: Array.isArray(dados.categories) ? dados.categories : [],
    transactions: Array.isArray(dados.transactions) ? dados.transactions : [],
    investments: Array.isArray(dados.investments) ? dados.investments : [],
    investmentOrders: Array.isArray(dados.investmentOrders) ? dados.investmentOrders : [],
    investmentDividends: Array.isArray(dados.investmentDividends) ? dados.investmentDividends : [],
    financingPlans: Array.isArray(dados.financingPlans) ? dados.financingPlans : [],
    financialGoals: Array.isArray(dados.financialGoals) ? dados.financialGoals : []
  };

  const tempFile = DB_FILE + '.tmp';
  fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tempFile, DB_FILE);
  return payload;
}

function lerCorpoJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString('utf-8');
      if (body.length > 10 * 1024 * 1024) reject(new Error('Payload muito grande'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function responderJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (method === 'GET' && pathname === '/api/status') {
      const db = lerBancoCompleto();
      return responderJson(res, 200, {
        status: 'online',
        modo: 'Servidor Local Node.js (banco_de_dados.json)',
        arquivoBanco: DB_FILE,
        initialized: Boolean(db)
      });
    }

    if (method === 'GET' && pathname === '/api/dados') {
      const db = lerBancoCompleto();
      return responderJson(res, 200, { status: 'success', data: db });
    }

    if ((method === 'POST' || method === 'PUT') && pathname === '/api/dados') {
      const body = await lerCorpoJson(req);
      const saved = salvarBancoCompleto(body);
      return responderJson(res, 200, { status: 'success', data: saved });
    }

    // Servir arquivos estáticos (index.html, css/style.css, js/app.js)
    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(DIR, safePath);

    if (fullPath.startsWith(DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      return res.end(fs.readFileSync(fullPath));
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ status: 'error', message: 'Arquivo ou rota não encontrada.' }));
  } catch (error) {
    console.error('[Erro Servidor]', error);
    responderJson(res, 500, { status: 'error', message: error.message });
  }
});

function abrirNavegador(url) {
  const plat = process.platform;
  if (plat === 'win32') exec(`start "" "${url}"`);
  else if (plat === 'darwin') exec(`open "${url}"`);
  else exec(`xdg-open "${url}"`);
}

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log('================================================================');
  console.log('  CONTROLE FINANCEIRO AVANÇADO - SERVIDOR LOCAL');
  console.log('================================================================');
  console.log(`  Interface Web : ${url}`);
  console.log(`  Banco de Dados: ${DB_FILE}`);
  console.log('================================================================');
  abrirNavegador(url);
});
