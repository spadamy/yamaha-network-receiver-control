@echo off
setlocal
cd /d "%~dp0"

set "CSC=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo [ERROR] .NET Framework csc.exe not found.
  exit /b 1
)

echo Building YamahaControl.exe...
"%CSC%" /nologo /target:winexe /optimize+ /platform:anycpu ^
  /win32icon:"app.ico" ^
  /out:"YamahaControl.exe" ^
  /reference:System.Windows.Forms.dll ^
  /reference:System.Drawing.dll ^
  /reference:System.Management.dll ^
  /reference:System.Web.Extensions.dll ^
  "launcher\YamahaControl.cs"

if errorlevel 1 (
  echo [ERROR] Build failed.
  exit /b 1
)

echo [OK] Built YamahaControl.exe successfully.
endlocal
