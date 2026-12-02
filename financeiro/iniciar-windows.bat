@echo off
title Controle Financeiro Local
cd /d "%~dp0"

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ==============================================================
    echo   Node.js nao encontrado! Abrindo diretamente no navegador...
    echo   (Os dados serao salvos no banco local IndexedDB do navegador)
    echo ==============================================================
    start "" "index.html"
    timeout /t 4 >nul
    exit /b
)

echo Iniciando Servidor Local com Banco de Dados em arquivo...
node server.js
pause
