@echo off
title Quantum Kernel Research Platform - Setup
echo ============================================================
echo  Quantum Kernel Research Platform - Initial Setup
echo ============================================================
echo.

REM --- Check Python 3.11 ---
set PY311="C:\Users\shriy\AppData\Local\Programs\Python\Python311\python.exe"
if not exist %PY311% (
    echo ERROR: Python 3.11 not found at %PY311%
    echo Please install Python 3.11 from https://python.org
    pause
    exit /b 1
)
echo [OK] Python 3.11 found

REM --- Install backend dependencies ---
echo.
echo Installing backend dependencies...
%PY311% -m pip install -r backend\requirements.txt
if errorlevel 1 (
    echo ERROR: Backend dependency installation failed
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed

REM --- Install frontend dependencies ---
echo.
echo Installing frontend dependencies...
cd frontend
call npm install
if errorlevel 1 (
    echo ERROR: Frontend dependency installation failed
    pause
    exit /b 1
)
cd ..
echo [OK] Frontend dependencies installed

echo.
echo ============================================================
echo  Setup complete!
echo.
echo  To start:
echo    1. Run start_backend.bat  (keep this window open)
echo    2. Run start_frontend.bat (keep this window open)
echo    3. Open http://localhost:5173 in your browser
echo ============================================================
pause
