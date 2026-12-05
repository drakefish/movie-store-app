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
      <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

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
          <div style={styles.ticketLabel}>MEMBERSHIP</div>
          <h1 style={styles.h1}>Your Library</h1>
          {library.length === 0 ? (
            <p style={styles.empty}>No films logged yet. Tap + to add one.</p>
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
            <button onClick={exportJSON} style={styles.toolBtn}>Export</button>
            <label style={styles.toolBtn}>
              Import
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

      <nav style={styles.nav}>
        <button onClick={() => setView('clerk')} style={{ ...styles.navBtn, ...(view === 'clerk' ? styles.navOn : {}) }}>
          <span style={styles.navIcon}>🎬</span>
          <span style={styles.navLabel}>Clerk</span>
        </button>
        <button onClick={() => { setEditing(null); setView('log') }} style={{ ...styles.navBtn, ...(view === 'log' ? styles.navOn : {}) }}>
          <span style={styles.navIcon}>+</span>
          <span style={styles.navLabel}>Log</span>
        </button>
        <button onClick={() => setView('library')} style={{ ...styles.navBtn, ...(view === 'library' ? styles.navOn : {}) }}>
          <span style={styles.navIcon}>📚</span>
          <span style={styles.navLabel}>Library</span>
        </button>
      </nav>
    </div>
  )
}

const styles = {
  app: { minHeight: '100vh', background: '#0e0c0a', color: '#e8e0d4', position: 'relative' },
  library: { maxWidth: 560, margin: '0 auto', padding: '40px 20px 140px' },
  ticketLabel: { fontSize: 9, letterSpacing: '3px', color: '#f5c518', fontWeight: 700, textAlign: 'center', marginBottom: 6 },
  h1: { fontFamily: "'Cormorant Garamond', serif", fontSize: 40, fontWeight: 500, textAlign: 'center', color: '#f5f0e6', marginBottom: 28 },
  empty: { textAlign: 'center', color: '#6a6458', fontStyle: 'italic' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 14 },
  card: { background: '#161410', border: '1px solid #2a241c', borderRadius: 8, padding: 8, textAlign: 'center', cursor: 'pointer', color: 'inherit' },
  cardPoster: { width: '100%', borderRadius: 4, aspectRatio: '2/3', objectFit: 'cover' },
  placeholder: { width: '100%', aspectRatio: '2/3', background: '#1e1a16', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#f5c518' },
  cardTitle: { fontSize: 12, marginTop: 8, lineHeight: 1.3, color: '#e8e0d4' },
  cardMeta: { fontSize: 10, color: '#8a8070', marginTop: 2 },
  tools: { display: 'flex', gap: 12, justifyContent: 'center', marginTop: 28 },
  toolBtn: { padding: '10px 18px', background: 'transparent', border: '1px solid #2a241c', borderRadius: 8, color: '#8a8070', fontSize: 12, cursor: 'pointer' },
  nav: { 
    position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)', 
    display: 'flex', gap: 4, zIndex: 50, 
    background: 'linear-gradient(180deg, #1a1612ee, #12100eee)', 
    padding: '8px 12px', borderRadius: 16, 
    border: '1px solid #2a241c',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  navBtn: { 
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
    padding: '10px 18px', borderRadius: 12, border: 'none', 
    background: 'transparent', color: '#8a8070', cursor: 'pointer',
  },
  navOn: { background: '#f5c518', color: '#1a1408' },
  navIcon: { fontSize: 18 },
  navLabel: { fontSize: 9, fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase' },
}
