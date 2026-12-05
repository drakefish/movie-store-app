import { TAGS, VERDICTS } from '../lib/library'

const IMG_BASE = 'https://image.tmdb.org/t/p/w500'

export default function FilmBox({ film, onClose, onEdit, onMove }) {
  if (!film) return null
  const poster = film.posterPath ? `${IMG_BASE}${film.posterPath}` : null
  const verdictLabel = VERDICTS.find(v => v.id === film.verdict)?.label || film.verdict

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.box} onClick={e => e.stopPropagation()}>
        <button onClick={onClose} style={styles.close}>✕</button>
        <div style={styles.inner}>
          {poster && <img src={poster} alt="" style={styles.poster} />}
          <div style={styles.info}>
            <h2 style={styles.title}>{film.title} {film.year && <span style={styles.year}>({film.year})</span>}</h2>
            <div style={styles.rating}>{'★'.repeat(Math.floor(film.rating))}{film.rating % 1 ? '½' : ''} <span style={styles.ratingNum}>{film.rating}</span></div>
            <div style={styles.verdict}>{verdictLabel}</div>
            {film.overview && <p style={styles.overview}>{film.overview}</p>}
            {film.genres?.length > 0 && <div style={styles.meta}>Genres: {film.genres.join(', ')}</div>}
            {film.runtime && <div style={styles.meta}>{film.runtime} min</div>}

            {film.worked?.tags?.length > 0 && (
              <div style={styles.section}>
                <div style={styles.sectionLabel}>What worked</div>
                <div style={styles.tags}>{film.worked.tags.map(t => <span key={t} style={styles.tag}>{t}</span>)}</div>
                {film.worked.notes && <p style={styles.notes}>{film.worked.notes}</p>}
              </div>
            )}
            {film.didnt?.tags?.length > 0 && (
              <div style={styles.section}>
                <div style={styles.sectionLabel}>What didn't</div>
                <div style={styles.tags}>{film.didnt.tags.map(t => <span key={t} style={styles.tag}>{t}</span>)}</div>
                {film.didnt.notes && <p style={styles.notes}>{film.didnt.notes}</p>}
              </div>
            )}
            {film.review && (
              <div style={styles.section}>
                <div style={styles.sectionLabel}>Review</div>
                <p style={styles.notes}>{film.review}</p>
              </div>
            )}

            <div style={styles.actions}>
              <button onClick={() => onEdit(film)} style={styles.btn}>Edit</button>
              <button onClick={() => onMove(film.id, 'watchlist')} style={styles.btn}>To Watchlist</button>
              <button onClick={() => onMove(film.id, 'backroom')} style={styles.btn}>Back Room</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: { position: 'fixed', inset: 0, background: '#000000aa', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { background: '#0c0c10', border: '1px solid #1a1a24', borderRadius: 16, maxWidth: 560, width: '100%', maxHeight: '90vh', overflow: 'auto', position: 'relative', color: '#e8e4de' },
  close: { position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: '#6e6e80', fontSize: 18, cursor: 'pointer', zIndex: 1 },
  inner: { display: 'flex', flexDirection: 'column', gap: 16, padding: 20 },
  poster: { width: '100%', maxWidth: 200, borderRadius: 8, alignSelf: 'center' },
  info: { flex: 1 },
  title: { fontFamily: "'Cormorant Garamond', serif", fontSize: 28, fontWeight: 400, margin: '0 0 8px', color: '#f0ece6' },
  year: { color: '#8a8a9a', fontSize: 20 },
  rating: { color: '#c9a87c', fontSize: 18, marginBottom: 4 },
  ratingNum: { fontSize: 14, color: '#8a8a9a' },
  verdict: { fontSize: 13, color: '#c9a87c', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 12 },
  overview: { fontSize: 14, lineHeight: 1.5, color: '#c0c0ca', margin: '8px 0' },
  meta: { fontSize: 12, color: '#8a8a9a', marginTop: 4 },
  section: { marginTop: 16 },
  sectionLabel: { fontSize: 10, letterSpacing: '2px', textTransform: 'uppercase', color: '#6e6e80', marginBottom: 6 },
  tags: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  tag: { padding: '4px 10px', borderRadius: 12, background: '#c9a87c18', color: '#c9a87c', fontSize: 11 },
  notes: { fontSize: 14, color: '#d0d0da', marginTop: 6, whiteSpace: 'pre-wrap' },
  actions: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  btn: { padding: '8px 14px', background: 'transparent', border: '1px solid #2a2a36', borderRadius: 8, color: '#c0c0ca', fontSize: 12, cursor: 'pointer' },
}
