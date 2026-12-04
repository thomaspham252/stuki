@echo off
chcp 65001 >nul
setlocal

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ==========================================
echo   KHOI DONG DU AN STUKI
echo ==========================================
echo.

if not exist "%ROOT_DIR%\backend\.venv\Scripts\uvicorn.exe" (
    echo [LOI] Khong tim thay Python venv tai "%ROOT_DIR%\backend\.venv".
    pause
    exit /b 1
)

echo [1/3] Dang khoi dong Backend FastAPI (port 8000)...
start "STUKI Backend (8000)" cmd /k "cd /d "%ROOT_DIR%\backend" && .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"

echo [2/3] Dang khoi dong Frontend Next.js (port 3000)...
start "STUKI Frontend (3000)" cmd /k "cd /d "%ROOT_DIR%" && npm run dev"

set "NGROK_EXE="
where ngrok >nul 2>nul
if %errorlevel%==0 (
    set "NGROK_EXE=ngrok"
) else if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\Ngrok.Ngrok_Microsoft.Winget.Source_8wekyb3d8bbwe\ngrok.exe" (
    set "NGROK_EXE=%LOCALAPPDATA%\Microsoft\WinGet\Packages\Ngrok.Ngrok_Microsoft.Winget.Source_8wekyb3d8bbwe\ngrok.exe"
)

if defined NGROK_EXE (
    echo [3/3] Dang khoi dong Ngrok tunnel (port 8000)...
    start "STUKI Ngrok (8000 -> SePay)" cmd /k ""%NGROK_EXE%" http 8000"
) else (
    echo [3/3] Bo qua Ngrok (khong tim thay ngrok.exe).
)

echo.
echo Hoan tat! Cac cua so da duoc mo:
echo   - Frontend : http://localhost:3000
echo   - Backend  : http://127.0.0.1:8000/docs
if defined NGROK_EXE (
    echo   - Ngrok UI : http://127.0.0.1:4040
)
echo.
endlocal
