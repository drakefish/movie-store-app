import { useState, useEffect } from 'react'
import MovieConcierge from './movie_concierge'
import ReturnSlip from './components/ReturnSlip'
import FilmBox from './components/FilmBox'
import { loadLibrary, saveLibrary } from './lib/library'

export default function App() {
  const [library, setLibrary] = useState([])
  const [view, setView] = useState('clerk')
  const [editing, setEditing] = useState(null)
  const [selectedFilm, setSelectedFilm] = useState(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setLibrary(loadLibrary())
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted) saveLibrary(library)
  }, [library, mounted])

  function handleSave(film) {
    setLibrary(prev => {
      const idx = prev.findIndex(f => f.id === film.id)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...film, updatedAt: new Date().toISOString() }
        return next
      }
      return [...prev, film]
    })
    setView('library')
    setEditing(null)
  }

  function handleMove(id, status) {
    setLibrary(prev => prev.map(f => f.id === id ? { ...f, status, updatedAt: new Date().toISOString() } : f))
    setSelectedFilm(null)
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `movie-store-library-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function importJSON(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (Array.isArray(data)) setLibrary(data)
      } catch (err) {
        alert('Could not import that file.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div style={styles.app}>
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />

      {view === 'clerk' && <MovieConcierge />}

      {view === 'log' && (
        <ReturnSlip
          existing={editing}
          onSave={handleSave}
          onCancel={() => { setView('clerk'); setEditing(null) }}
        />
      )}

      {view === 'library' && (
        <div style={styles.library}>
          <h1 style={styles.h1}>Your Library</h1>
          {library.length === 0 ? (
            <p style={styles.empty}>No films logged yet. Tap the + button to add one.</p>
          ) : (
            <div style={styles.grid}>
              {library.map(f => (
                <button key={f.id} onClick={() => setSelectedFilm(f)} style={styles.card}>
                  {f.posterPath ? (
                    <img src={`https://image.tmdb.org/t/p/w185${f.posterPath}`} alt="" style={styles.cardPoster} />
                  ) : (
                    <div style={styles.placeholder}>{f.title.slice(0, 1)}</div>
                  )}
                  <div style={styles.cardTitle}>{f.title}</div>
                  <div style={styles.cardMeta}>{f.year} · {f.rating}★</div>
                </button>
              ))}
            </div>
          )}
          <div style={styles.tools}>
            <button onClick={exportJSON} style={styles.toolBtn}>Export JSON</button>
            <label style={styles.toolBtn}>
              Import JSON
              <input type="file" accept=".json" onChange={importJSON} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      )}

      {selectedFilm && (
        <FilmBox
          film={selectedFilm}
          onClose={() => setSelectedFilm(null)}
          onEdit={f => { setEditing(f); setView('log'); setSelectedFilm(null) }}
          onMove={handleMove}
        />
      )}

      <div style={styles.fab}>
        <button onClick={() => setView('clerk')} style={{ ...styles.fabBtn, ...(view === 'clerk' ? styles.fabOn : {}) }} title="Ask the Clerk">
          🎬
        </button>
        <button onClick={() => { setEditing(null); setView('log') }} style={{ ...styles.fabBtn, ...(view === 'log' ? styles.fabOn : {}) }} title="Log a film">
          +
        </button>
        <button onClick={() => setView('library')} style={{ ...styles.fabBtn, ...(view === 'library' ? styles.fabOn : {}) }} title="Library">
          📚
        </button>
      </div>
    </div>
  )
}

const styles = {
  app: { minHeight: '100vh', background: '#060608', color: '#d0d0da', position: 'relative' },
  library: { maxWidth: 560, margin: '0 auto', padding: '40px 20px 100px' },
  h1: { fontFamily: "'Cormorant Garamond', serif", fontSize: 36, fontWeight: 400, textAlign: 'center', color: '#f0ece6', marginBottom: 24 },
  empty: { textAlign: 'center', color: '#6e6e80', fontStyle: 'italic' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 16 },
  card: { background: '#0c0c10', border: '1px solid #1a1a24', borderRadius: 12, padding: 8, textAlign: 'center', cursor: 'pointer', color: 'inherit' },
  cardPoster: { width: '100%', borderRadius: 6, aspectRatio: '2/3', objectFit: 'cover' },
  placeholder: { width: '100%', aspectRatio: '2/3', background: '#1a1a24', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, color: '#c9a87c' },
  cardTitle: { fontSize: 13, marginTop: 8, lineHeight: 1.3 },
  cardMeta: { fontSize: 11, color: '#8a8a9a', marginTop: 2 },
  tools: { display: 'flex', gap: 12, justifyContent: 'center', marginTop: 32 },
  toolBtn: { padding: '8px 16px', background: 'transparent', border: '1px solid #2a2a36', borderRadius: 8, color: '#8a8a9a', fontSize: 12, cursor: 'pointer' },
  fab: { position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 12, zIndex: 50, background: '#0c0c10ee', padding: '10px 16px', borderRadius: 28, border: '1px solid #1a1a24', backdropFilter: 'blur(8px)' },
  fabBtn: { width: 48, height: 48, borderRadius: '50%', border: '1px solid #2a2a36', background: '#101018', color: '#c9a87c', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  fabOn: { background: '#c9a87c', color: '#060608', borderColor: '#c9a87c' },
}
