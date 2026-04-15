cd /backend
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
│   └── requirements.txt   # google-generativeai
├── frontend/              # React UI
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
