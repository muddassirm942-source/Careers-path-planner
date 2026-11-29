@echo off
:: push-to-github.bat
:: Run from project root after installing Git for Windows (https://git-scm.com)
:: This script initialises git, checks secrets are NOT staged, and pushes.

setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ============================================
echo   Career Path Planner - GitHub Push Script
echo ============================================
echo.

:: Check git is available
where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] git is not found in PATH.
    echo Please install Git for Windows from https://git-scm.com and re-run.
    pause
    exit /b 1
)

:: Initialise repo if needed
if not exist ".git\" (
    echo [init] Initialising git repository...
    git init
    git branch -M main
)

:: Safety: check .gitignore exists
if not exist ".gitignore" (
    echo [ERROR] .gitignore is missing! Aborting for safety.
    pause
    exit /b 1
)

:: Stage all files (gitignore excludes .env, node_modules, .next)
git add .

:: SAFETY CHECK: unstage .env if it was accidentally staged
git diff --cached --name-only | findstr /x ".env" >nul 2>&1
if not errorlevel 1 (
    echo.
    echo WARNING: .env was staged. Removing from staging now.
    git restore --staged .env
    echo OK - .env has been unstaged. It will NOT be pushed.
    echo.
)

git diff --cached --name-only | findstr /x ".env.local" >nul 2>&1
if not errorlevel 1 (
    echo WARNING: .env.local was staged. Removing from staging now.
    git restore --staged .env.local
)

echo.
echo [staged files]
git diff --cached --name-only
echo.

:: Set remote
git remote | findstr /x "origin" >nul 2>&1
if errorlevel 1 (
    echo [remote] Adding origin...
    git remote add origin https://github.com/muddassirm942-source/Careers-path-planner.git
) else (
    echo [remote] origin already set.
)

:: Commit
git commit -m "feat: add complete Career Path Planner app" || echo [info] Nothing new to commit.

:: Push
echo.
echo [push] Pushing to GitHub...
git push -u origin main

echo.
echo Done! Visit https://github.com/muddassirm942-source/Careers-path-planner
echo.
echo Next steps:
echo   1. Add your GEMINI_API_KEY to .env locally (never commit it!)
echo   2. Deploy on Vercel and add GEMINI_API_KEY in Project Settings
echo.
pause
