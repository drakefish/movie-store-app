import { VERDICTS } from '../lib/library'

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
            <div style={styles.ticketLabel}>FILM BOX</div>
            <h2 style={styles.title}>{film.title} {film.year && <span style={styles.year}>({film.year})</span>}</h2>
            <div style={styles.rating}>{'\u2605'.repeat(Math.floor(film.rating))}{film.rating % 1 ? '\u00bd' : ''} <span style={styles.ratingNum}>{film.rating}</span></div>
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
              <button onClick={() => onMove(film.id, 'watchlist')} style={styles.btn}>Watchlist</button>
              <button onClick={() => onMove(film.id, 'backroom')} style={styles.btn}>Back Room</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: { position: 'fixed', inset: 0, background: '#000000cc', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { background: 'linear-gradient(180deg, #161410, #12100e)', border: '1px solid #2a241c', borderRadius: 12, maxWidth: 520, width: '100%', maxHeight: '90vh', overflow: 'auto', position: 'relative', color: '#e8e0d4' },
  close: { position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: '#6a6458', fontSize: 18, cursor: 'pointer', zIndex: 1 },
  inner: { display: 'flex', flexDirection: 'column', gap: 16, padding: 20 },
  poster: { width: '100%', maxWidth: 180, borderRadius: 6, alignSelf: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' },
  info: { flex: 1 },
  ticketLabel: { fontSize: 9, letterSpacing: '3px', color: '#f5c518', fontWeight: 700, marginBottom: 6 },
  title: { fontFamily: "'Cormorant Garamond', serif", fontSize: 28, fontWeight: 500, margin: '0 0 8px', color: '#f5f0e6' },
  year: { color: '#8a8070', fontSize: 20 },
  rating: { color: '#f5c518', fontSize: 16, marginBottom: 4 },
  ratingNum: { fontSize: 13, color: '#8a8070' },
  verdict: { fontSize: 11, color: '#f5c518', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 12, fontWeight: 600 },
  overview: { fontSize: 14, lineHeight: 1.55, color: '#c8c0b0', margin: '8px 0' },
  meta: { fontSize: 12, color: '#8a8070', marginTop: 4 },
  section: { marginTop: 16 },
  sectionLabel: { fontSize: 9, letterSpacing: '2px', textTransform: 'uppercase', color: '#6a6458', marginBottom: 6, fontWeight: 600 },
  tags: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  tag: { padding: '4px 10px', borderRadius: 12, background: '#f5c51818', color: '#f5c518', fontSize: 11 },
  notes: { fontSize: 14, color: '#d0c8b8', marginTop: 6, whiteSpace: 'pre-wrap' },
  actions: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20 },
  btn: { padding: '10px 16px', background: 'transparent', border: '1px solid #2a241c', borderRadius: 8, color: '#c8c0b0', fontSize: 12, cursor: 'pointer' },
}
