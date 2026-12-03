@echo off
title Sistema Teologico Academico - Inicializador
chcp 65001 > nul
cls

echo ====================================================================
echo          SISTEMA ACADEMICO DE TEOLOGIA (EXPERT & MASTER)
echo ====================================================================
echo.
echo [1/2] Verificando ambiente local...
echo.

:: Tenta iniciar servidor local leve via Python se disponivel para melhor experiencia
python --version >nul 2>&1
if %errorlevel% equ 0 (
    echo [2/2] Servidor local iniciado via Python na porta 8080.
    echo Abrindo o sistema no seu navegador padrao...
    echo.
    echo --------------------------------------------------------------------
    echo Para fechar o sistema, basta fechar esta janela preta.
    echo --------------------------------------------------------------------
    start http://localhost:8080/index.html
    python -m http.server 8080
    exit /b
)

:: Caso python nao esteja disponivel, abre diretamente o index.html no navegador padrao
echo [2/2] Abrindo arquivo index.html diretamente no navegador...
start "" "%~dp0index.html"

echo.
echo Sistema aberto com sucesso!
pause
