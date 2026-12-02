#!/bin/bash
cd "$(dirname "$0")"

if ! command -v node &> /dev/null; then
  echo "Node.js não encontrado. Abrindo diretamente no navegador (IndexedDB local)..."
  if [[ "$OSTYPE" == "darwin"* ]]; then
    open "index.html"
  else
    xdg-open "index.html"
  fi
  exit 0
fi

echo "Iniciando Servidor Local com Banco de Dados na pasta..."
node server.js
