@echo off
setlocal

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo HeritageVerse requires Node.js 18 or newer on your PATH.
    pause
    exit /b 1
)

set "PORT=0"
node "%~dp0frontend\server.js" --open
if errorlevel 1 (
    echo HeritageVerse stopped with an error.
    pause
    exit /b 1
)
