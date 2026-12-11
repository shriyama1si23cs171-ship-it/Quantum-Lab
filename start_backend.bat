@echo off
title Quantum Kernel Research Platform - Backend
echo ============================================================
echo  Quantum Kernel Research Platform - Backend Server
echo  API:  http://localhost:8000
echo  Docs: http://localhost:8000/api/docs
echo ============================================================
echo.

REM Use Python 3.11 which has all Qiskit packages
set PY311="C:\Users\shriy\AppData\Local\Programs\Python\Python311\python.exe"

REM Check if Python 3.11 exists, fall back to py -3.11
if not exist %PY311% (
    echo Python 3.11 not found at default path. Trying py launcher...
    set PY311="py -3.11"
)

cd /d "%~dp0backend"
%PY311% -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
