@echo off
chcp 65001 > nul
title CPU Price & Benchmark Tracker
cd /d "%~dp0"
echo ====================================================
echo   CPU価格・性能比較サーバーを起動しています...
echo ====================================================
start "" http://localhost:3457
node server.js
pause
