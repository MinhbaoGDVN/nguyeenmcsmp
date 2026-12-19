@echo off
chcp 65001 >nul
title Up code len GitHub - nguyeenmcsmp
cd /d "%~dp0"

where git >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Git. Tai o: https://git-scm.com
  pause
  exit /b 1
)

if not exist ".git" (
  echo [INFO] Khoi tao git lan dau...
  git init -b main
  git remote add origin https://github.com/MinhbaoGDVN/nguyeenmcsmp.git
)

git remote get-url origin >nul 2>nul
if errorlevel 1 git remote add origin https://github.com/MinhbaoGDVN/nguyeenmcsmp.git

if not exist ".gitignore" (
  > .gitignore echo node_modules/
  >> .gitignore echo .vercel/
  >> .gitignore echo .env*
  >> .gitignore echo .DS_Store
)

git add -A

git diff --cached --quiet
if errorlevel 1 (
  for /f "tokens=1-3 delims=/ " %%a in ("%date%") do set D=%%c-%%b-%%a
  for /f "tokens=1-2 delims=: " %%a in ("%time%") do set T=%%a:%%b
  git commit -m "Cap nhat %D% %T%"
) else (
  echo [INFO] Khong co thay doi moi de commit.
)

echo.
echo [INFO] Dang day len GitHub...
git push -u origin main
if errorlevel 1 (
  echo.
  echo [INFO] Push bi tu choi, dang keo ban moi nhat ve roi thu lai...
  git pull origin main --rebase --allow-unrelated-histories -X theirs
  if errorlevel 1 (
    echo [LOI] Co xung dot. Sua file bi xung dot roi chay lai file nay.
    pause
    exit /b 1
  )
  git push -u origin main
)

if errorlevel 1 (
  echo [LOI] Day that bai. Xem thong bao phia tren.
) else (
  echo.
  echo [OK] Xong! Xem tai: https://github.com/MinhbaoGDVN/nguyeenmcsmp
)
echo.
pause