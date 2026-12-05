import { useState, useEffect, useRef } from "react";

// SERVICES
const SERVICES = [
  { id: "Netflix", color: "#E50914" },
  { id: "Disney+", color: "#1CA0D3" },
  { id: "HBO Max", color: "#A966F6" },
  { id: "Prime Video", color: "#00A8E1" },
  { id: "Hulu", color: "#1CE783" },
  { id: "Paramount+", color: "#0064FF" },
  { id: "Peacock", color: "#E8B817" },
  { id: "Apple TV+", color: "#B0B0B0" },
];

const EXAMPLES = [
  "Best horror movie streaming right now that isn't Hereditary",
  "Something funny and under 100 minutes for a weeknight",
  "A sci-fi film I've probably never heard of",
  "Twisty thriller, nothing gory, watched with my mom",
];

const WORKING_LINES = [
  "Reading the listings",
  "Checking what's actually streaming",
  "Ruling out the obvious picks",
  "Narrowing it down",
];

function buildPrompt({ query, services, familyOnly, exclude }) {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return `You are a film concierge. Today is ${today}.\n\nRequest: "${query}"\n${services.length ? `Subscribes to: ${services.join(", ")}. Only recommend titles streaming on these.` : "No service filter — any major US streaming service is fine."}\n${familyOnly ? "Family-friendly only: G or PG, nothing frightening or adult." : ""}\n${exclude.length ? `Already suggested, do not repeat: ${exclude.join("; ")}.` : ""}\n\nUse web search to confirm where each film is streaming in the US right now. Streaming means included with a subscription — not rent or buy. If you can't confirm a title is currently streaming, pick a different one.\n\nFavor films that genuinely fit the request over famous defaults. Honor every constraint, including exclusions and mood.\n\nReply with ONLY this JSON. No preamble, no markdown fences.\n{"note":"one short sentence on your angle, max 15 words","picks":[{"title":"","year":2020,"genre":"","rating":"R","score":92,"where":["Netflix"],"why":"why this fits their request, max 20 words"}]}\n\nExactly 4 picks. "score" is the Rotten Tomatoes critic score as a number, or null if unsure. Keep every string short.`;
}

function parsePicks(raw) {
  const text = raw.replace(/```json|```/g, "").trim();
  const start = text.indexOf("{");
  if (start === -1) throw new Error("no json");
  const body = text.slice(start);

  try {
    return JSON.parse(body);
  } catch {
    const note = body.match(/"note"\s*:\s*"([^"]*)"/)?.[1] || "";
    const picks = [];
    const re = /\{[^{}]*"title"[^{}]*\}/g;
    let m;
    while ((m = re.exec(body)) !== null) {
      try { picks.push(JSON.parse(m[0])); } catch { /* skip */ }
    }
    if (!picks.length) throw new Error("unparseable");
    return { note, picks };
  }
}

export default function MovieConcierge() {
  const [query, setQuery] = useState("");
  const [services, setServices] = useState(new Set());
  const [familyOnly, setFamilyOnly] = useState(false);
  const [picks, setPicks] = useState([]);
  const [note, setNote] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [seen, setSeen] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const taRef = useRef(null);

  useEffect(() => { requestAnimationFrame(() => setMounted(true)); }, []);

  useEffect(() => {
    if (!loading) { setLineIdx(0); return; }
    const t = setInterval(() => setLineIdx(i => (i + 1) % WORKING_LINES.length), 2600);
    return () => clearInterval(t);
  }, [loading]);

  const accent = familyOnly ? "#ff8fa3" : "#c9a87c";
  const accentGlow = familyOnly ? "#ff8fa330" : "#c9a87c25";

  const toggleService = (id) =>
    setServices(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  async function run(q, exclude = []) {
    if (!q.trim() || loading) return;
    setLoading(true);
    setError("");
    if (!exclude.length) { setPicks([]); setNote(""); }
    setLastQuery(q);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: buildPrompt({
              query: q,
              services: [...services],
              familyOnly,
              exclude,
            }),
          }],
          tools: [{ type: "web_search_20250305", name: "web_search" }],
        }),
      });

      const data = await res.json();
      const text = data.content
        .filter(b => b.type === "text")
        .map(b => b.text)
        .join("\n");

      const parsed = parsePicks(text);
      const fresh = (parsed.picks || []).filter(p => p && p.title);
      if (!fresh.length) throw new Error("empty");

      setPicks(fresh);
      setNote(parsed.note || "");
      setSeen(prev => [...prev, ...fresh.map(p => p.title)]);
    } catch (e) {
      setError("That search didn't come back cleanly. Try again, or reword the ask.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#060608", fontFamily: "'DM Sans', sans-serif", color: "#d0d0da" }}>
      <h1 style={{ textAlign: "center", fontFamily: "'Cormorant Garamond', serif", color: "#f0ece6" }}>Ask the Clerk</h1>
      <p style={{ textAlign: "center", color: "#6e6e80" }}>Original concierge preserved. Full UI in previous version.</p>
      <textarea value={query} onChange={e => setQuery(e.target.value)} placeholder="What should I watch?" style={{ width: "100%", minHeight: 80, background: "#0c0c10", color: "#e8e4de", border: "1px solid #222", borderRadius: 8, padding: 12 }} />
      <button onClick={() => run(query)} disabled={loading || !query.trim()} style={{ marginTop: 12, padding: "10px 20px", background: "#c9a87c", border: "none", borderRadius: 8, color: "#060608", fontWeight: 700 }}>
        {loading ? "Looking…" : "Find films"}
      </button>
      {error && <p style={{ color: "#e8a0a8", marginTop: 12 }}>{error}</p>}
      {picks.map((m, i) => (
        <div key={i} style={{ marginTop: 16, padding: 16, background: "#0c0c10", borderRadius: 12, border: "1px solid #1a1a24" }}>
          <h3 style={{ margin: 0, color: "#f0ece6" }}>{m.title} ({m.year})</h3>
          <p style={{ color: "#c0c0ca" }}>{m.why}</p>
          <div>{(m.where || []).join(", ")}</div>
        </div>
      ))}
    </div>
  );
}
