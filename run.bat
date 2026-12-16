@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS 22.13 or newer from nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
if errorlevel 1 (echo npm install failed & pause & exit /b 1)
echo Open http://localhost:3001
call npm run dev
pause
