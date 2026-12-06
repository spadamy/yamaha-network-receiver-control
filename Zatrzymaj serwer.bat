@echo off
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*YamahaControl*server.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Write-Host ('Zatrzymano serwer Yamaha Control (PID ' + $_.ProcessId + ')') }"
timeout /t 2 >nul
