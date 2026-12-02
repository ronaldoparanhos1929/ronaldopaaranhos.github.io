@echo off
cd /d "%~dp0"
echo Servidor local em http://localhost:8080/index.html (feche esta janela para encerrar)
start "" "http://localhost:8080/index.html"
python -m http.server 8080
pause
