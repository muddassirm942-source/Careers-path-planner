#!/usr/bin/env bash
# push-to-github.sh
# Run this script from the project root to safely initialise git and push.
# Prerequisites: git must be installed and you must be authenticated to GitHub.

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo ""
echo "============================================"
echo "  Career Path Planner — GitHub Push Script"
echo "============================================"
echo ""

# ── Safety check: .env must NOT be staged ───────────────────────────────────
if git rev-parse --git-dir > /dev/null 2>&1; then
  echo "[check] Git repo already initialised."
else
  echo "[init] Initialising git repository…"
  git init
  git branch -M main
fi

# Make sure .gitignore is in place before adding anything
if [ ! -f ".gitignore" ]; then
  echo "[error] .gitignore is missing! Aborting for safety."
  exit 1
fi

# Stage all files (gitignore will exclude .env, node_modules, .next)
git add .

# ── Safety gate: abort if .env is staged ───────────────────────────────────
if git diff --cached --name-only | grep -q "^\.env$"; then
  echo ""
  echo "⚠️  WARNING: .env was staged. Removing it from staging now."
  git restore --staged .env
  echo "✅  .env has been unstaged. It will NOT be pushed."
  echo ""
fi

# Double-check no key-containing file slipped through
for f in $(git diff --cached --name-only); do
  if grep -q "GEMINI_API_KEY\s*=\s*[A-Za-z0-9]" "$f" 2>/dev/null; then
    echo "⚠️  WARNING: $f looks like it may contain an API key value. Unstaging it."
    git restore --staged "$f"
  fi
done

echo ""
echo "[staged files]"
git diff --cached --name-only
echo ""

# Set remote
if git remote | grep -q "origin"; then
  echo "[remote] origin already set."
else
  echo "[remote] Adding origin…"
  git remote add origin https://github.com/muddassirm942-source/Careers-path-planner.git
fi

# Commit
git commit -m "feat: add complete Career Path Planner app

- Next.js 14 SPA with form + results + error views
- Stitch-faithful design (purple gradient header, three result cards)
- Secure /api/plan route calling Gemini 1.5 Flash
- Server-side validation, HTML stripping, 25-second timeout
- Safe JSON parsing with graceful fallback
- .env.example template, .gitignore excludes secrets
- README with API-key safety warning at top" || echo "[info] Nothing new to commit."

# Push
echo ""
echo "[push] Pushing to GitHub…"
git push -u origin main

echo ""
echo "✅  Done! Visit https://github.com/muddassirm942-source/Careers-path-planner"
echo ""
echo "Next steps:"
echo "  1. Add your GEMINI_API_KEY to .env locally (never commit it)"
echo "  2. Deploy on Vercel and add GEMINI_API_KEY in Project → Settings → Environment Variables"
