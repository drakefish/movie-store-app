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
    <form onSubmit={handleSubmit} style={styles.form}>
      <div style={styles.header}>
        <h2 style={styles.h2}>Return Slip</h2>
        <button type="button" onClick={onCancel} style={styles.close}>✕</button>
      </div>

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
            {loadingDetails && <div style={styles.meta}>Loading details…</div>}
          </div>
        </div>
      )}

      <label style={styles.label}>Rating</label>
      <div style={styles.stars}>
        {halfStars.map(v => (
          <button
            key={v}
            type="button"
            onClick={() => setRating(v)}
            style={{ ...styles.star, color: v <= rating ? '#c9a87c' : '#3a3a48' }}
          >
            {v % 1 === 0 ? '★' : '½'}
          </button>
        ))}
        <span style={styles.ratingNum}>{rating || '—'}</span>
      </div>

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
        placeholder="Notes on what worked…"
        style={styles.textarea}
        rows={2}
      />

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
        placeholder="Notes on what didn't…"
        style={styles.textarea}
        rows={2}
      />

      <label style={styles.label}>Review (optional)</label>
      <textarea
        value={review}
        onChange={e => setReview(e.target.value)}
        style={styles.textarea}
        rows={3}
      />

      <div style={styles.row}>
        <div>
          <label style={styles.label}>Date watched</label>
          <input type="date" value={watchedOn} onChange={e => setWatchedOn(e.target.value)} style={styles.input} />
        </div>
        <div>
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
  )
}

const styles = {
  form: {
    background: '#0c0c10',
    border: '1px solid #1a1a24',
    borderRadius: 16,
    padding: 20,
    maxWidth: 480,
    margin: '0 auto',
    color: '#e8e4de',
    fontFamily: "'DM Sans', sans-serif",
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  h2: { fontFamily: "'Cormorant Garamond', serif", fontWeight: 400, fontSize: 28, margin: 0, color: '#c9a87c' },
  close: { background: 'none', border: 'none', color: '#6e6e80', fontSize: 18, cursor: 'pointer' },
  label: { display: 'block', fontSize: 11, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#6e6e80', margin: '14px 0 6px' },
  input: { width: '100%', padding: '10px 12px', background: '#101018', border: '1px solid #222230', borderRadius: 8, color: '#e8e4de', fontSize: 15 },
  textarea: { width: '100%', padding: '10px 12px', background: '#101018', border: '1px solid #222230', borderRadius: 8, color: '#e8e4de', fontSize: 14, resize: 'vertical' },
  suggestions: { background: '#101018', border: '1px solid #222230', borderRadius: 8, marginTop: 4, maxHeight: 240, overflow: 'auto' },
  suggestion: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '8px 10px', background: 'none', border: 'none', color: '#e8e4de', textAlign: 'left', cursor: 'pointer' },
  thumb: { width: 36, height: 54, objectFit: 'cover', borderRadius: 4 },
  preview: { display: 'flex', gap: 12, marginTop: 12, alignItems: 'flex-start' },
  poster: { width: 80, borderRadius: 6 },
  meta: { fontSize: 12, color: '#8a8a9a', marginTop: 2 },
  stars: { display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  star: { background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', padding: 2 },
  ratingNum: { marginLeft: 8, color: '#c9a87c', fontWeight: 600 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  chip: { padding: '6px 12px', borderRadius: 16, border: '1px solid #2a2a36', background: '#101018', color: '#8a8a9a', fontSize: 12, cursor: 'pointer' },
  chipOn: { borderColor: '#c9a87c', background: '#c9a87c22', color: '#c9a87c' },
  row: { display: 'flex', gap: 12 },
  check: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 14 },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  btnSecondary: { padding: '10px 18px', background: 'transparent', border: '1px solid #2a2a36', borderRadius: 8, color: '#8a8a9a', cursor: 'pointer' },
  btnPrimary: { padding: '10px 22px', background: 'linear-gradient(135deg, #c9a87c, #a88b64)', border: 'none', borderRadius: 8, color: '#060608', fontWeight: 700, cursor: 'pointer' },
}
