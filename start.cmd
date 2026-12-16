@echo off
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "PARPY="
for /f "delims=" %%A in ('py -3.12 -c "import sys; print(sys.executable)" 2^>nul') do set "PARPY=%%A"
if exist "%PARPY%" goto launch
for /f "delims=" %%A in ('powershell.exe -NoProfile -Command "Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | ForEach-Object { Join-Path $_.InstallLocation 'dependencies\python\python.exe' }"') do if exist "%%A" set "PARPY=%%A"
if exist "%PARPY%" goto launch
echo Parchi needs Python 3.12. See README.md in this folder.
pause
exit /b 1
:launch
if /i "%~1"=="--check" goto check
"%PARPY%" -B -u -m server.main --open
if errorlevel 1 pause
exit /b
:check
"%PARPY%" -B -u -m tests.check
exit /b %errorlevel%
