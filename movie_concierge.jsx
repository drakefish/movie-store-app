import { useState, useEffect, useRef } from "react";

// ═══════════════════════════════════════════════════════════════
// SERVICES
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
// PROMPT
// ═══════════════════════════════════════════════════════════════
function buildPrompt({ query, services, familyOnly, exclude }) {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return `You are a film concierge. Today is ${today}.

Request: "${query}"
${services.length ? `Subscribes to: ${services.join(", ")}. Only recommend titles streaming on these.` : "No service filter — any major US streaming service is fine."}
${familyOnly ? "Family-friendly only: G or PG, nothing frightening or adult." : ""}
${exclude.length ? `Already suggested, do not repeat: ${exclude.join("; ")}.` : ""}

Use web search to confirm where each film is streaming in the US right now. Streaming means included with a subscription — not rent or buy. If you can't confirm a title is currently streaming, pick a different one.

Favor films that genuinely fit the request over famous defaults. Honor every constraint, including exclusions and mood.

Reply with ONLY this JSON. No preamble, no markdown fences.
{"note":"one short sentence on your angle, max 15 words","picks":[{"title":"","year":2020,"genre":"","rating":"R","score":92,"where":["Netflix"],"why":"why this fits their request, max 20 words"}]}

Exactly 4 picks. "score" is the Rotten Tomatoes critic score as a number, or null if unsure. Keep every string short.`;
}

// Salvage partial JSON if the response gets cut off mid-array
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

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════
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
  const accentDim = familyOnly ? "#ff8fa322" : "#c9a87c18";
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

  const scoreColor = (s) =>
    s == null ? "#5a5a6e" : s >= 95 ? "#4ade80" : s >= 90 ? "#86efac" : s >= 80 ? "#fbbf24" : "#fb923c";
  const ratingColor = (r) =>
    ({ G: "#4ade80", PG: "#fbbf24", "PG-13": "#fb923c", R: "#f87171" }[r] || "#6b7280");

  const label = {
    fontSize: 9, fontWeight: 700, textTransform: "uppercase",
    letterSpacing: "4px", color: "#5a5a6e", marginBottom: 12,
    fontFamily: "'Cormorant Garamond', serif",
  };

  const chip = (on, color) => ({
    padding: "7px 15px", borderRadius: 7,
    border: `1px solid ${on ? color + "50" : "#2a2a36"}`,
    background: on ? color + "12" : "#10101a",
    color: on ? color : "#6e6e80",
    fontWeight: 600, fontSize: 12, cursor: "pointer",
    transition: "all 0.2s ease", fontFamily: "'DM Sans', sans-serif",
  });

  return (
    <div style={{
      minHeight: "100vh", background: "#060608",
      fontFamily: "'DM Sans', sans-serif", color: "#d0d0da",
      position: "relative", overflowX: "hidden",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,500&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Ambient light */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        <div style={{
          position: "absolute", top: "-30%", left: "35%",
          width: 900, height: 600,
          background: `radial-gradient(ellipse, ${accentGlow} 0%, transparent 65%)`,
          transition: "background 0.6s ease",
        }} />
      </div>

      {/* Grain */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1, opacity: 0.35,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E")`,
      }} />

      <div style={{
        maxWidth: 560, margin: "0 auto", padding: "40px 20px 80px",
        position: "relative", zIndex: 2,
        opacity: mounted ? 1 : 0, transform: mounted ? "none" : "translateY(16px)",
        transition: "all 1s cubic-bezier(0.23, 1, 0.32, 1)",
      }}>

        {/* ═══ HEADER ═══ */}
        <header style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ width: 40, height: 1, background: accent, margin: "0 auto 16px", opacity: 0.4 }} />
          <p style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: 11, fontWeight: 600,
            letterSpacing: "5px", textTransform: "uppercase", color: accent,
            opacity: 0.7, marginBottom: 14,
          }}>
            {familyOnly ? "Family Collection" : "Curated Cinema"}
          </p>
          <h1 style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: 46, fontWeight: 300,
            fontStyle: "italic", margin: 0, lineHeight: 1, color: "#f0ece6",
          }}>
            What should I watch?
          </h1>
          <p style={{ color: "#6e6e80", fontSize: 12.5, marginTop: 14, letterSpacing: "0.4px" }}>
            Describe the mood. Get four films you can start tonight.
          </p>
        </header>

        {/* ═══ THE ASK ═══ */}
        <section style={{ marginBottom: 26 }}>
          <div style={{
            background: "#0c0c10", border: "1px solid #16161e", borderRadius: 16,
            padding: 4, boxShadow: `0 20px 60px #00000050`,
          }}>
            <textarea
              ref={taRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(query); }
              }}
              placeholder="I wonder what the best horror movie to stream right now is, that isn't…"
              rows={3}
              style={{
                width: "100%", background: "transparent", border: "none",
                outline: "none", resize: "none", color: "#e8e4de",
                fontFamily: "'Cormorant Garamond', serif", fontSize: 19,
                lineHeight: 1.5, padding: "18px 18px 8px",
              }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 12px 12px" }}>
              <button
                onClick={() => run(query)}
                disabled={!query.trim() || loading}
                style={{
                  padding: "11px 30px", borderRadius: 9, border: "none",
                  background: !query.trim() || loading
                    ? "#14141c"
                    : familyOnly
                      ? "linear-gradient(135deg, #ff6b95, #ff9a76)"
                      : "linear-gradient(135deg, #c9a87c, #a88b64)",
                  color: !query.trim() || loading ? "#3a3a48" : "#060608",
                  fontWeight: 700, fontSize: 13, letterSpacing: "0.8px",
                  textTransform: "uppercase", cursor: !query.trim() || loading ? "default" : "pointer",
                  fontFamily: "'DM Sans', sans-serif",
                  boxShadow: !query.trim() || loading ? "none" : `0 8px 28px ${accentGlow}`,
                  transition: "all 0.3s ease",
                }}>
                {loading ? "Looking…" : "Find films"}
              </button>
            </div>
          </div>

          {/* Starters */}
          {!picks.length && !loading && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
              {EXAMPLES.map(ex => (
                <button key={ex} onClick={() => { setQuery(ex); run(ex); }} style={{
                  padding: "7px 13px", borderRadius: 20, border: "1px solid #1e1e28",
                  background: "transparent", color: "#6e6e80", fontSize: 11.5,
                  cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                  transition: "all 0.2s ease", textAlign: "left",
                }}>
                  {ex}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ═══ CONSTRAINTS ═══ */}
        <section style={{ marginBottom: 20 }}>
          <div style={label}>What you pay for</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {SERVICES.map(s => (
              <button key={s.id} onClick={() => toggleService(s.id)}
                style={chip(services.has(s.id), s.color)}>
                {s.id}
              </button>
            ))}
          </div>
          <p style={{ color: "#4a4a5e", fontSize: 11, marginTop: 9, fontStyle: "italic" }}>
            {services.size === 0 ? "Searching every service" : `Only ${[...services].join(", ")}`}
          </p>
        </section>

        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 13, marginBottom: 34,
        }}>
          <span style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: 13,
            color: "#7a7a8e", fontWeight: 500, letterSpacing: "1px",
          }}>Family-friendly only</span>
          <button
            aria-pressed={familyOnly}
            onClick={() => setFamilyOnly(k => !k)}
            style={{
              width: 48, height: 24, borderRadius: 12, border: "none",
              background: familyOnly ? "linear-gradient(135deg, #ff6b95, #ffb347)" : "#111116",
              position: "relative", cursor: "pointer",
              transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
              boxShadow: familyOnly
                ? "0 0 24px #ff6b9525"
                : "inset 0 1px 4px #00000060, inset 0 0 0 1px #1a1a22",
            }}>
            <div style={{
              width: 18, height: 18, borderRadius: "50%",
              background: familyOnly ? "#fff" : "#2a2a34",
              position: "absolute", top: 3, left: familyOnly ? 27 : 3,
              transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
            }} />
          </button>
        </div>

        {/* ═══ WORKING ═══ */}
        {loading && (
          <div style={{ textAlign: "center", padding: "20px 0 34px" }}>
            <div style={{
              display: "flex", justifyContent: "center", gap: 5, marginBottom: 16,
            }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: 5, height: 5, borderRadius: "50%", background: accent,
                  animation: `pulse 1.4s ${i * 0.18}s infinite ease-in-out`,
                }} />
              ))}
            </div>
            <p style={{
              fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5,
              letterSpacing: "2px", textTransform: "uppercase", color: "#5a5a6e",
            }}>
              {WORKING_LINES[lineIdx]}
            </p>
          </div>
        )}

        {/* ═══ ERROR ═══ */}
        {error && !loading && (
          <div style={{
            border: "1px solid #3a2226", background: "#170f11", borderRadius: 12,
            padding: "16px 18px", marginBottom: 24,
          }}>
            <p style={{ color: "#e8a0a8", fontSize: 13, marginBottom: 10 }}>{error}</p>
            <button onClick={() => run(lastQuery)} style={{
              padding: "7px 18px", borderRadius: 7, border: "1px solid #3a2226",
              background: "transparent", color: "#c98d95", fontSize: 11.5,
              fontWeight: 600, cursor: "pointer", letterSpacing: "0.6px",
            }}>
              Try again
            </button>
          </div>
        )}

        {/* ═══ RESULTS ═══ */}
        {picks.length > 0 && !loading && (
          <section>
            {note && (
              <p style={{
                fontFamily: "'Cormorant Garamond', serif", fontSize: 17,
                fontStyle: "italic", color: "#8a8a9e", textAlign: "center",
                marginBottom: 26, lineHeight: 1.5,
              }}>
                {note}
              </p>
            )}

            {picks.map((m, i) => (
              <article key={m.title + i} style={{
                background: "#0c0c10", border: "1px solid #16161e", borderRadius: 16,
                marginBottom: 14, overflow: "hidden",
                boxShadow: "0 16px 50px #00000045",
                animation: `rise 0.6s ${i * 0.09}s both cubic-bezier(0.23, 1, 0.32, 1)`,
              }}>
                <div style={{
                  height: 2,
                  background: `linear-gradient(90deg, transparent 8%, ${accent}55 50%, transparent 92%)`,
                }} />
                <div style={{ padding: "22px 22px 20px" }}>
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h2 style={{
                        fontFamily: "'Cormorant Garamond', serif", fontSize: 25,
                        fontWeight: 500, fontStyle: "italic", color: "#f0ece6",
                        margin: "0 0 8px", lineHeight: 1.15,
                      }}>{m.title}</h2>

                      <div style={{
                        display: "flex", alignItems: "center", gap: 9,
                        flexWrap: "wrap", marginBottom: 12,
                      }}>
                        <span style={{
                          fontFamily: "'JetBrains Mono', monospace", fontSize: 11,
                          color: "#7a7a8e",
                        }}>{m.year}</span>
                        {m.genre && <>
                          <span style={{ color: "#3a3a4a" }}>·</span>
                          <span style={{
                            fontFamily: "'Cormorant Garamond', serif", fontSize: 13,
                            color: accent, fontWeight: 600, letterSpacing: "1px",
                            textTransform: "uppercase",
                          }}>{m.genre}</span>
                        </>}
                        {m.rating && <>
                          <span style={{ color: "#3a3a4a" }}>·</span>
                          <span style={{
                            fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
                            fontWeight: 600, padding: "3px 7px", borderRadius: 4,
                            border: `1px solid ${ratingColor(m.rating)}33`,
                            color: ratingColor(m.rating),
                          }}>{m.rating}</span>
                        </>}
                      </div>
                    </div>

                    {m.score != null && (
                      <div style={{
                        flexShrink: 0, width: 42, height: 42, borderRadius: "50%",
                        border: `2px solid ${scoreColor(m.score)}55`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5,
                        fontWeight: 700, color: scoreColor(m.score),
                        background: `${scoreColor(m.score)}08`,
                      }}>{m.score}</div>
                    )}
                  </div>

                  {m.why && (
                    <p style={{
                      color: "#9a9aac", fontSize: 13.5, lineHeight: 1.6,
                      marginBottom: 14,
                    }}>{m.why}</p>
                  )}

                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    {(m.where || []).map(w => {
                      const svc = SERVICES.find(s => s.id.toLowerCase() === String(w).toLowerCase());
                      const c = svc ? svc.color : "#7a7a8e";
                      return (
                        <span key={w} style={{
                          padding: "5px 13px", borderRadius: 6,
                          background: c + "10", color: c, fontSize: 11,
                          fontWeight: 600, border: `1px solid ${c}22`,
                        }}>{w}</span>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}

            <button onClick={() => run(lastQuery, seen)} disabled={loading} style={{
              display: "block", margin: "24px auto 0", padding: "11px 30px",
              borderRadius: 8, border: "1px solid #2a2a38", background: "transparent",
              color: "#6e6e80", fontWeight: 600, fontSize: 12, cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif", letterSpacing: "1px",
              textTransform: "uppercase", transition: "all 0.2s ease",
            }}>
              Four more
            </button>
          </section>
        )}

        {/* ═══ FOOTER ═══ */}
        <div style={{ textAlign: "center", marginTop: 52 }}>
          <div style={{ width: 20, height: 1, background: "#3a3a4a", margin: "0 auto 12px" }} />
          <p style={{
            fontFamily: "'Cormorant Garamond', serif", color: "#4a4a5e", fontSize: 10.5,
            letterSpacing: "3px", textTransform: "uppercase", fontWeight: 500,
          }}>
            Availability checked live · US listings
          </p>
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; margin: 0; }
        textarea::placeholder { color: #4a4a5e; font-style: italic; }
        button:hover:not(:disabled) { filter: brightness(1.25); }
        button:active:not(:disabled) { transform: scale(0.98); }
        button:focus-visible, textarea:focus-visible {
          outline: 2px solid ${accent}; outline-offset: 2px;
        }
        ::selection { background: ${accent}33; }
        @keyframes rise {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.2; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
