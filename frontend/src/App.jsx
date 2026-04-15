import { useState, useRef, useEffect } from "react";

const API_BASE = "http://localhost:8000";

const SUGGESTIONS = [
  { label: "Trade status TRD-4821", query: "What is the status of trade ID TRD-4821?" },
  { label: "Check trade 99201",     query: "Check trade 99201" },
  { label: "Is TRD-1234 settled?",  query: "Is trade TRD-1234 settled?" },
  { label: "TRD-5500 details",      query: "Show me details for TRD-5500" },
  { label: "What's the weather?",   query: "What's the weather today?" },
  { label: "Tell me a joke",        query: "Tell me a joke" },
  { label: "Show my portfolio",     query: "Show me my portfolio" },
];

const STATUS_COLORS = {
  Settled:    { dot: "#639922", bg: "#EAF3DE", text: "#3B6D11" },
  Pending:    { dot: "#EF9F27", bg: "#FAEEDA", text: "#854F0B" },
  Failed:     { dot: "#E24B4A", bg: "#FCEBEB", text: "#A32D2D" },
  Processing: { dot: "#378ADD", bg: "#E6F1FB", text: "#185FA5" },
};

function TradeCard({ trade }) {
  const sc = STATUS_COLORS[trade.status] || STATUS_COLORS.Processing;
  return (
    <div style={{ background: "#fff", border: "0.5px solid #e0e0e0", borderRadius: 10, padding: "10px 14px", marginTop: 8, fontSize: 13 }}>
      {[
        ["Trade ID",     trade.id],
        ["Asset",        trade.asset],
        ["Quantity",     `${trade.qty} shares`],
        ["Price",        trade.price],
        ["Trade Date",   trade.date],
        ["Counterparty", trade.counterparty],
      ].map(([label, val]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: "0.5px solid #f0f0f0" }}>
          <span style={{ color: "#888" }}>{label}</span>
          <span style={{ fontWeight: 500 }}>{val}</span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
        <span style={{ color: "#888" }}>Status</span>
        <span style={{ background: sc.bg, color: sc.text, padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
          <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: sc.dot, marginRight: 5 }} />
          {trade.status}
        </span>
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display: "flex", flexDirection: isUser ? "row-reverse" : "row", gap: 10, marginBottom: 16, alignItems: "flex-start" }}>
      <div style={{
        width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 600, flexShrink: 0, marginTop: 2,
        background: isUser ? "#B5D4F4" : "#9FE1CB",
        color: isUser ? "#0C447C" : "#085041",
      }}>
        {isUser ? "U" : "AI"}
      </div>
      <div style={{ maxWidth: "82%" }}>
        {msg.tag && (
          <div style={{
            display: "inline-block", fontSize: 11, padding: "2px 8px", borderRadius: 20, marginBottom: 5,
            background: msg.tag === "blocked" ? "#FCEBEB" : msg.tag === "allowed" ? "#EAF3DE" : "#E6F1FB",
            color: msg.tag === "blocked" ? "#A32D2D" : msg.tag === "allowed" ? "#3B6D11" : "#185FA5",
          }}>
            {msg.tag === "blocked" ? "Request blocked" : msg.tag === "allowed" ? "Valid trade query" : "Processing…"}
          </div>
        )}
        <div style={{
          padding: "10px 14px", borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
          background: isUser ? "#378ADD" : "#f5f5f5",
          color: isUser ? "#E6F1FB" : "#1a1a1a",
          fontSize: 14, lineHeight: 1.55,
        }}>
          {msg.text}
          {msg.trade && <TradeCard trade={msg.trade} />}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([
    { role: "agent", text: "Hi! I'm the Trade Investigator. Ask me about any trade by its ID — e.g. \"What is the status of TRD-4821?\"" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (text) => {
    const query = (text || input).trim();
    if (!query || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: query }]);
    setLoading(true);
    setMessages(prev => [...prev, { role: "agent", text: "Checking your request…", tag: "processing" }]);

    try {
      const res = await fetch(`${API_BASE}/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      const g = data.guardrail;

      setMessages(prev => {
        const updated = [...prev];
        updated.pop(); // remove loading bubble
        if (g.intent === "trade_query") {
          if (data.not_found) {
            updated.push({ role: "agent", tag: "allowed", text: `Trade ID "${g.trade_id}" was not found. Please verify the ID and try again.` });
          } else {
            updated.push({ role: "agent", tag: "allowed", text: `Here are the details for trade ${g.trade_id}:`, trade: data.trade });
          }
        } else {
          updated.push({ role: "agent", tag: "blocked", text: `${g.reason} ${g.suggestion}` });
        }
        return updated;
      });
    } catch {
      setMessages(prev => { const u = [...prev]; u.pop(); u.push({ role: "agent", text: "Could not reach the backend. Is it running on port 8000?" }); return u; });
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>Trade Investigator</h1>
        <p style={{ fontSize: 13, color: "#888", margin: "4px 0 0" }}>AI-powered trade status lookup with guard rails</p>
      </div>

      <div style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 11, color: "#aaa", marginBottom: 6 }}>Try these examples</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {SUGGESTIONS.map(s => (
            <button key={s.label} onClick={() => send(s.query)}
              style={{ fontSize: 12, padding: "4px 10px", borderRadius: 20, border: "0.5px solid #ddd", background: "#fafafa", color: "#555", cursor: "pointer" }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ minHeight: 300, marginBottom: 16 }}>
        {messages.map((m, i) => <Message key={i} msg={m} />)}
        <div ref={bottomRef} />
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask about a trade ID..."
          style={{ flex: 1, padding: "9px 13px", fontSize: 14, borderRadius: 8, border: "0.5px solid #ccc", outline: "none" }}
        />
        <button onClick={() => send()} disabled={loading || !input.trim()}
          style={{ padding: "9px 18px", fontSize: 14, borderRadius: 8, border: "0.5px solid #ccc", background: loading ? "#eee" : "#378ADD", color: loading ? "#999" : "#fff", cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? "…" : "Send"}
        </button>
      </div>
    </div>
  );
}
