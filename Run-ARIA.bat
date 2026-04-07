@echo off
REM ==========================================
REM   ARIA v2.0 - Electron Application Launcher
REM   Windows Batch Script
REM ==========================================

cls
echo.
echo ╔════════════════════════════════════════╗
echo ║  🚀 ARIA v2.0 - STARTING DESKTOP APP   ║
echo ╚════════════════════════════════════════╝
echo.
echo 📦  Launching ARIA Desktop Agent...
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo ⚠️  Dependencies not installed!
    echo Installing npm packages...
    call npm install
)

REM Launch Electron
npx electron . %*

REM Show exit message
if %errorlevel% equ 0 (
    echo.
    echo ✓ ARIA application closed successfully
) else (
    echo.
    echo ❌ Error: Application failed to start (exit code %errorlevel%)
    pause
)

exit /b %errorlevel%
