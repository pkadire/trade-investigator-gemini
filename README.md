# Trade Investigator — Gemini Guard Rails Agent

AI-powered trade status lookup with guard rails — powered by **Google Gemini 1.5 Flash (free tier)**.

---

## What changed from the Claude version?

Only 4 lines in `backend/main.py` changed. Everything else — guard rails logic, system prompt, trade lookup, frontend — is identical.

| | Claude version | Gemini version |
|---|---|---|
| Library | `anthropic` | `google-generativeai` |
| API key env var | `ANTHROPIC_API_KEY` | `GOOGLE_API_KEY` |
| Client setup | `Anthropic()` | `genai.configure(api_key=...)` |
| API call | `client.messages.create(...)` | `model.generate_content(...)` |
| Cost | Pay per use | **Free tier (1500 req/day)** |

---

## Free tier limits (Gemini 1.5 Flash)

| Limit | Value |
|---|---|
| Requests per day | 1,500 |
| Requests per minute | 15 |
| No credit card needed | Yes |

1,500 requests/day is more than enough for demos and development.

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- A free Google Gemini API key (no credit card)

### 1. Get your free Gemini API key
1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with your Google account
3. Click **"Create API key"**
4. Copy the key (starts with `AIza...`)

### 2. Clone / unzip and set up backend
```bash
cd trade-investigator-gemini/backend

# Create virtual environment
python -m venv .venv
source .venv/Scripts/activate     # Git Bash on Windows
# source .venv/bin/activate        # Mac / Linux

# Install dependencies
pip install -r requirements.txt

# Add your API key
cp ../.env.example .env
notepad .env                       # Windows
# nano .env                        # Mac / Linux
# → replace  your_google_api_key_here  with your real AIza... key

# Start backend
uvicorn main:app --reload --port 8000
```

### 3. Start frontend (new terminal)
```bash
cd trade-investigator-gemini/frontend
npm install
npm run dev
```

Open **http://localhost:3000** — done!

---

## Project structure

```
trade-investigator-gemini/
├── backend/
│   ├── main.py            # FastAPI + Gemini guard rails
│   └── requirements.txt   # google-generativeai instead of anthropic
├── frontend/              # React UI — zero changes from Claude version
│   ├── src/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example           # GOOGLE_API_KEY template
├── .gitignore
└── README.md
```

---

## Demo trade IDs

| Trade ID | Status | Asset |
|---|---|---|
| TRD-4821 | Settled | AAPL |
| TRD-1234 | Settled | TSLA |
| 99201 | Pending | MSFT |
| TRD-9999 | Failed | AMZN |
| TRD-5500 | Processing | NVDA |

---

## API reference

### `GET /health`
```json
{ "status": "ok", "model": "gemini-1.5-flash", "tier": "free" }
```

### `POST /query`
```json
// Request
{ "message": "What is the status of trade TRD-4821?" }

// Response
{
  "guardrail": { "intent": "trade_query", "trade_id": "TRD-4821" },
  "trade": { "id": "TRD-4821", "status": "Settled", ... },
  "model_used": "gemini-1.5-flash"
}
```

---

## License
MIT
