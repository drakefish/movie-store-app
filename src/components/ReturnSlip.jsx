import { useState, useEffect, useRef } from 'react'
import { TAGS, VERDICTS, createFilm } from '../lib/library'
import { searchMovies, getMovieDetails } from '../lib/tmdb'

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY

export default function ReturnSlip({ onSave, onCancel, existing }) {
  const [titleQuery, setTitleQuery] = useState(existing?.title || '')
  const [suggestions, setSuggestions] = useState([])
  const [selected, setSelected] = useState(null)
  const [rating, setRating] = useState(existing?.rating || 0)
  const [verdict, setVerdict] = useState(existing?.verdict || 'mixed')
  const [workedTags, setWorkedTags] = useState(new Set(existing?.worked?.tags || []))
  const [workedNotes, setWorkedNotes] = useState(existing?.worked?.notes || '')
  const [didntTags, setDidntTags] = useState(new Set(existing?.didnt?.tags || []))
  const [didntNotes, setDidntNotes] = useState(existing?.didnt?.notes || '')
  const [review, setReview] = useState(existing?.review || '')
  const [watchedOn, setWatchedOn] = useState(existing?.watchedOn || '')
  const [watchedWith, setWatchedWith] = useState(existing?.watchedWith || '')
  const [rewatch, setRewatch] = useState(existing?.rewatch || false)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const debounce = useRef(null)

  useEffect(() => {
    if (!titleQuery.trim() || selected) {
      setSuggestions([])
      return
    }
    clearTimeout(debounce.current)
    debounce.current = setTimeout(async () => {
      const results = await searchMovies(titleQuery, TMDB_KEY)
      setSuggestions(results)
    }, 300)
    return () => clearTimeout(debounce.current)
  }, [titleQuery, selected])

  async function selectSuggestion(s) {
    setSelected(s)
    setTitleQuery(s.title)
    setSuggestions([])
    setLoadingDetails(true)
    const details = await getMovieDetails(s.tmdbId, TMDB_KEY)
    setLoadingDetails(false)
    if (details) setSelected(prev => ({ ...prev, ...details }))
  }

  function toggleTag(set, tag) {
    set(prev => {
      const n = new Set(prev)
      n.has(tag) ? n.delete(tag) : n.add(tag)
      return n
    })
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!titleQuery.trim()) return
    const film = createFilm({
      ...(existing || {}),
      title: selected?.title || titleQuery,
      year: selected?.year || null,
      rating,
      verdict,
      worked: { tags: [...workedTags], notes: workedNotes },
      didnt: { tags: [...didntTags], notes: didntNotes },
      review,
      watchedOn: watchedOn || null,
      watchedWith,
      rewatch,
      posterPath: selected?.posterPath || null,
      overview: selected?.overview || '',
      genres: selected?.genres || [],
      runtime: selected?.runtime || null,
      tmdbId: selected?.tmdbId || null,
      status: 'watched',
    })
    onSave(film)
  }

  const halfStars = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]

  return (
    <div style={styles.wrap}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.header}>
          <div>
            <div style={styles.ticketLabel}>RETURN SLIP</div>
            <h2 style={styles.h2}>Log a Film</h2>
          </div>
          <button type="button" onClick={onCancel} style={styles.close}>✕</button>
        </div>

        <div style={styles.section}>
          <label style={styles.label}>Title</label>
          <input
            value={titleQuery}
            onChange={e => { setTitleQuery(e.target.value); setSelected(null) }}
            placeholder="Search for a film…"
            style={styles.input}
            autoFocus
          />
          {suggestions.length > 0 && (
            <div style={styles.suggestions}>
              {suggestions.map(s => (
                <button key={s.tmdbId} type="button" onClick={() => selectSuggestion(s)} style={styles.suggestion}>
                  {s.posterUrl && <img src={s.posterUrl} alt="" style={styles.thumb} />}
                  <span>{s.title} {s.year && `(${s.year})`}</span>
                </button>
              ))}
            </div>
          )}
          {selected?.posterUrl && (
            <div style={styles.preview}>
              <img src={selected.posterUrl} alt="" style={styles.poster} />
              <div>
                <strong>{selected.title}</strong> {selected.year && `(${selected.year})`}
                {selected.runtime && <div style={styles.meta}>{selected.runtime} min</div>}
                {selected.genres?.length > 0 && <div style={styles.meta}>{selected.genres.join(', ')}</div>}
                {loadingDetails && <div style={styles.meta}>Loading…</div>}
              </div>
            </div>
          )}
        </div>

        <div style={styles.section}>
          <label style={styles.label}>Rating</label>
          <div style={styles.stars}>
            {halfStars.map(v => (
              <button
                key={v}
                type="button"
                onClick={() => setRating(v)}
                style={{ ...styles.star, color: v <= rating ? '#f5c518' : '#3a3530' }}
              >
                {v % 1 === 0 ? '\u2605' : '\u00bd'}
              </button>
            ))}
            <span style={styles.ratingNum}>{rating || '\u2014'}</span>
          </div>
        </div>

        <div style={styles.section}>
          <label style={styles.label}>Verdict</label>
          <div style={styles.chips}>
            {VERDICTS.map(v => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVerdict(v.id)}
                style={{ ...styles.chip, ...(verdict === v.id ? styles.chipOn : {}) }}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div style={styles.section}>
          <label style={styles.label}>What worked</label>
          <div style={styles.chips}>
            {TAGS.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => toggleTag(setWorkedTags, t)}
                style={{ ...styles.chip, ...(workedTags.has(t) ? styles.chipOn : {}) }}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={workedNotes}
            onChange={e => setWorkedNotes(e.target.value)}
            placeholder="Notes…"
            style={styles.textarea}
            rows={2}
          />
        </div>

        <div style={styles.section}>
          <label style={styles.label}>What didn't</label>
          <div style={styles.chips}>
            {TAGS.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => toggleTag(setDidntTags, t)}
                style={{ ...styles.chip, ...(didntTags.has(t) ? styles.chipOn : {}) }}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            value={didntNotes}
            onChange={e => setDidntNotes(e.target.value)}
            placeholder="Notes…"
            style={styles.textarea}
            rows={2}
          />
        </div>

        <div style={styles.section}>
          <label style={styles.label}>Review (optional)</label>
          <textarea
            value={review}
            onChange={e => setReview(e.target.value)}
            style={styles.textarea}
            rows={3}
          />
        </div>

        <div style={styles.row}>
          <div style={{ flex: 1 }}>
            <label style={styles.label}>Date watched</label>
            <input type="date" value={watchedOn} onChange={e => setWatchedOn(e.target.value)} style={styles.input} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={styles.label}>Watched with</label>
            <input value={watchedWith} onChange={e => setWatchedWith(e.target.value)} style={styles.input} />
          </div>
        </div>

        <label style={styles.check}>
          <input type="checkbox" checked={rewatch} onChange={e => setRewatch(e.target.checked)} />
          Rewatch
        </label>

        <div style={styles.actions}>
          <button type="button" onClick={onCancel} style={styles.btnSecondary}>Cancel</button>
          <button type="submit" style={styles.btnPrimary} disabled={!titleQuery.trim()}>
            Save to Library
          </button>
        </div>
      </form>
    </div>
  )
}

const styles = {
  wrap: { padding: '24px 16px 120px', maxWidth: 480, margin: '0 auto' },
  form: {
    background: 'linear-gradient(180deg, #161410 0%, #12100e 100%)',
    border: '1px solid #2a241c',
    borderRadius: 12,
    padding: '20px 18px 24px',
    color: '#e8e0d4',
    fontFamily: "'DM Sans', sans-serif",
    boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,220,150,0.05)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  ticketLabel: { fontSize: 9, letterSpacing: '3px', color: '#f5c518', fontWeight: 700, marginBottom: 4 },
  h2: { fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: 32, margin: 0, color: '#f5f0e6' },
  close: { background: 'none', border: 'none', color: '#6a6458', fontSize: 18, cursor: 'pointer', padding: 4 },
  section: { marginBottom: 20 },
  label: { display: 'block', fontSize: 10, letterSpacing: '1.8px', textTransform: 'uppercase', color: '#8a8070', marginBottom: 8, fontWeight: 600 },
  input: { width: '100%', padding: '12px 14px', background: '#1a1714', border: '1px solid #2e2820', borderRadius: 8, color: '#e8e0d4', fontSize: 15 },
  textarea: { width: '100%', padding: '12px 14px', background: '#1a1714', border: '1px solid #2e2820', borderRadius: 8, color: '#e8e0d4', fontSize: 14, resize: 'vertical', marginTop: 8 },
  suggestions: { background: '#1a1714', border: '1px solid #2e2820', borderRadius: 8, marginTop: 6, maxHeight: 220, overflow: 'auto' },
  suggestion: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px', background: 'none', border: 'none', color: '#e8e0d4', textAlign: 'left', cursor: 'pointer' },
  thumb: { width: 32, height: 48, objectFit: 'cover', borderRadius: 3 },
  preview: { display: 'flex', gap: 14, marginTop: 14, alignItems: 'flex-start' },
  poster: { width: 72, borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.4)' },
  meta: { fontSize: 12, color: '#8a8070', marginTop: 2 },
  stars: { display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' },
  star: { background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', padding: '4px 2px' },
  ratingNum: { marginLeft: 10, color: '#f5c518', fontWeight: 600, fontSize: 14 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { padding: '8px 14px', borderRadius: 20, border: '1px solid #2e2820', background: '#1a1714', color: '#8a8070', fontSize: 12, cursor: 'pointer' },
  chipOn: { borderColor: '#f5c518', background: '#f5c51818', color: '#f5c518' },
  row: { display: 'flex', gap: 14, marginBottom: 16 },
  check: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, fontSize: 14, color: '#c8c0b0' },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: 12 },
  btnSecondary: { padding: '12px 20px', background: 'transparent', border: '1px solid #2e2820', borderRadius: 8, color: '#8a8070', cursor: 'pointer', fontSize: 14 },
  btnPrimary: { padding: '12px 24px', background: 'linear-gradient(180deg, #f5c518, #d4a010)', border: 'none', borderRadius: 8, color: '#1a1408', fontWeight: 700, cursor: 'pointer', fontSize: 14 },
}
