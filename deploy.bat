@echo off
REM ============================================================
REM  Publish the latest portfolio to https://thirayume.github.io
REM  Normal editing: https://thirayume.github.io/admin/ (GitHub Actions rebuilds).
REM  Local editing: change content\*.md, run ..\build_all.bat (in cv_build),
REM  then double-click THIS file to push the update live.
REM ============================================================
cd /d "%~dp0"
echo Publishing to https://thirayume.github.io ...
git add -A
git commit -m "Update portfolio %date% %time%"
if errorlevel 1 echo (nothing new to commit)
git push origin main
echo.
echo Done. GitHub Pages will rebuild in ~1 minute:
echo   https://thirayume.github.io/
echo.
pause
