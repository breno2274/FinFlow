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
  echo SDK do .NET nao encontrado: abrindo so a demonstracao.
  call npm run dev:site -- --open
) else (
  call npm run dev -- --open
)
pause
