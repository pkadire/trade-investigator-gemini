from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai
import os
import json
import re

# ---------------------------------------------------------------------------
# Configure Gemini client
# ---------------------------------------------------------------------------
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

app = FastAPI(title="Trade Investigator API (Gemini)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Mock trade database  –  replace with your real DB / API calls
# ---------------------------------------------------------------------------
MOCK_TRADES = {
    "TRD-4821": {"id": "TRD-4821", "status": "Settled",    "asset": "AAPL", "qty": 150, "price": "$182.40", "date": "2026-04-11", "counterparty": "Goldman Sachs"},
    "TRD-1234": {"id": "TRD-1234", "status": "Settled",    "asset": "TSLA", "qty":  50, "price": "$234.10", "date": "2026-04-10", "counterparty": "JP Morgan"},
    "TRD-9999": {"id": "TRD-9999", "status": "Failed",     "asset": "AMZN", "qty":  30, "price": "$185.60", "date": "2026-04-12", "counterparty": "Citi"},
    "99201":    {"id": "99201",    "status": "Pending",     "asset": "MSFT", "qty": 200, "price": "$415.00", "date": "2026-04-13", "counterparty": "Morgan Stanley"},
    "TRD-5500": {"id": "TRD-5500", "status": "Processing", "asset": "NVDA", "qty":  80, "price": "$875.20", "date": "2026-04-13", "counterparty": "UBS"},
}

# ---------------------------------------------------------------------------
# Guard-rails system prompt  (identical logic — only the API call changes)
# ---------------------------------------------------------------------------
GUARDRAILS_PROMPT = """You are a Guard Rails Agent for a Trade Investigator system.

Your ONLY job:
1. Decide if the user message is a genuine trade status inquiry.
2. If YES  → respond ONLY with valid JSON: {"intent":"trade_query","trade_id":"<extracted_id>"}
3. If NO   → respond ONLY with valid JSON: {"intent":"off_topic","reason":"<one friendly sentence explaining why this is out of scope>","suggestion":"<one sentence hint about valid queries>"}

Valid queries  : asking about trade status, settlement, details for a specific trade ID.
Invalid queries: weather, jokes, general finance questions, portfolio questions, news, anything unrelated to a specific trade lookup.

Trade IDs can be alphanumeric (TRD-4821) or numeric (99201).
Respond ONLY with the JSON object. No markdown, no preamble."""

# ---------------------------------------------------------------------------
# Gemini model — gemini-1.5-flash is FREE tier (1500 req/day, no card needed)
# ---------------------------------------------------------------------------
gemini_model = genai.GenerativeModel(
    model_name="gemini-2.5-flash",
    system_instruction=GUARDRAILS_PROMPT,
)

# ---------------------------------------------------------------------------
# Schemas  (unchanged from Claude version)
# ---------------------------------------------------------------------------
class QueryRequest(BaseModel):
    message: str


class GuardrailResult(BaseModel):
    intent: str
    trade_id: str | None = None
    reason: str | None = None
    suggestion: str | None = None


class TradeResponse(BaseModel):
    guardrail: GuardrailResult
    trade: dict | None = None
    not_found: bool = False
    model_used: str = "gemini-2.5-flash"


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {"status": "ok", "model": "gemini-2.5-flash", "tier": "free"}


@app.post("/query", response_model=TradeResponse)
def query_trade(req: QueryRequest):
    # ── Step 1: run guard rails via Gemini ──────────────────────────────────
    try:
        response = gemini_model.generate_content(req.message)
        raw = response.text.strip()
        raw = re.sub(r"```json|```", "", raw).strip()
        guardrail = GuardrailResult(**json.loads(raw))
    except Exception as e:
        print(f"ERROR: {e}")
        raise HTTPException(status_code=500, detail=f"Guard rails error: {str(e)}")

    # ── Step 2: if valid trade query, look up the trade ─────────────────────
    if guardrail.intent == "trade_query" and guardrail.trade_id:
        tid = guardrail.trade_id.upper()
        trade = MOCK_TRADES.get(tid) or MOCK_TRADES.get(guardrail.trade_id)
        if trade:
            return TradeResponse(guardrail=guardrail, trade=trade)
        else:
            return TradeResponse(guardrail=guardrail, not_found=True)

    # ── Step 3: off-topic → return rejection details ─────────────────────────
    return TradeResponse(guardrail=guardrail)
