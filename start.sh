#!/bin/bash
# start.sh — boots backend and frontend in parallel

set -e

echo "🔍 Trade Investigator — starting up..."

# ── backend ──────────────────────────────────────────────────────────────────
if [ ! -f "backend/.env" ]; then
  echo ""
  echo "⚠️  No .env found in backend/. Copying from .env.example..."
  cp .env.example backend/.env
  echo "   👉 Edit backend/.env and set your ANTHROPIC_API_KEY, then re-run."
  exit 1
fi

cd backend
if [ ! -d ".venv" ]; then
  echo "📦 Creating Python virtual environment..."
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -r requirements.txt -q
echo "✅ Backend deps ready"
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# ── frontend ──────────────────────────────────────────────────────────────────
cd frontend
if [ ! -d "node_modules" ]; then
  echo "📦 Installing frontend dependencies..."
  npm install -q
fi
echo "✅ Frontend deps ready"
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Backend  → http://localhost:8000"
echo "  API docs → http://localhost:8000/docs"
echo "  Frontend → http://localhost:3000"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Press Ctrl+C to stop both servers"
echo ""

# wait and clean up on Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" INT
wait
