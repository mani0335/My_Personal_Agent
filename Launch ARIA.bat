@echo off
title ARIA – AI Personal Agent
cd /d "%~dp0"

echo.
echo  ╔════════════════════════════════════════╗
echo  ║       ARIA – AI Personal Agent        ║
echo  ║     Powered by Groq + Llama 3.3       ║
echo  ╚════════════════════════════════════════╝
echo.

:: Check if node_modules exists, if not install
if not exist "node_modules" (
    echo  [*] First run: Installing dependencies...
    echo  [*] Please wait 1-2 minutes...
    npm install --silent
    echo  [OK] Done!
    echo.
)

:: Launch ARIA desktop app
echo  [*] Launching ARIA on your desktop...
node_modules\.bin\electron.cmd .

exit /b 0
