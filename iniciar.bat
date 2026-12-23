@echo off
rem Prepara e abre o Finflow neste computador
title Finflow
cd /d "%~dp0"

if not exist node_modules (
  echo Baixando dependencias...
  call npm install
  if errorlevel 1 (
    echo Nao foi possivel instalar as dependencias.
    pause
    exit /b 1
  )
)

where dotnet >nul 2>nul
if errorlevel 1 (
  echo Falta o SDK do .NET 10. Baixe em https://dotnet.microsoft.com/download e abra este arquivo de novo.
  pause
  exit /b 1
)
call npm run dev -- --open
pause
