@echo off
title Quantum Kernel Research Platform - Frontend
echo ============================================================
echo  Quantum Kernel Research Platform - Frontend Dev Server
echo  URL: http://localhost:5173
echo ============================================================
echo.
cd /d "%~dp0frontend"
node_modules\.bin\vite.cmd --port 5173
