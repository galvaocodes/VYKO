@echo off
title VYKO - Inicializador

echo ==================================
echo        INICIANDO O VYKO
echo ==================================

start "VYKO - Backend" cmd /k "cd /d ""%~dp0backend"" && call .venv\Scripts\activate.bat && uvicorn app.main:app --reload"

timeout /t 3 /nobreak >nul

start "VYKO - Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo VYKO iniciado!
echo Mantenha as duas janelas abertas.
echo.
pause