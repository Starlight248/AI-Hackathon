@echo off
setlocal

node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit((major === 22 ? Math.max(minor, 12) === minor : Math.sign(major - 22) === 1) ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo HeritageVerse requires Node.js 22.12 or newer on your PATH.
    pause
    exit /b 1
)

set "ENTRANCE=%~dp0heritageverse-source\HeritageVerse\frontend"
if not exist "%ENTRANCE%\dist\index.html" (
    if not exist "%ENTRANCE%\node_modules\.bin\vite.cmd" call npm --prefix "%ENTRANCE%" ci --no-audit --no-fund
    if exist "%ENTRANCE%\node_modules\.bin\vite.cmd" call npm --prefix "%ENTRANCE%" run build
)

set "PORT=0"
node "%~dp0frontend\server.js" --open
if errorlevel 1 (
    echo HeritageVerse stopped with an error.
    pause
    exit /b 1
)
