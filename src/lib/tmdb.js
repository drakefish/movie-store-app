const TMDB_BASE = 'https://api.themoviedb.org/3'
const IMG_BASE = 'https://image.tmdb.org/t/p/w342'

export async function searchMovies(query, apiKey) {
  if (!query.trim() || !apiKey) return []
  const url = `${TMDB_BASE}/search/movie?api_key=${apiKey}&query=${encodeURIComponent(query)}&include_adult=false&page=1`
  const res = await fetch(url)
  if (!res.ok) return []
  const data = await res.json()
  return (data.results || []).slice(0, 8).map(m => ({
    tmdbId: m.id,
    title: m.title,
    year: m.release_date ? parseInt(m.release_date.slice(0, 4), 10) : null,
    posterPath: m.poster_path,
    overview: m.overview || '',
    posterUrl: m.poster_path ? `${IMG_BASE}${m.poster_path}` : null,
  }))
}

export async function getMovieDetails(tmdbId, apiKey) {
  if (!tmdbId || !apiKey) return null
  const url = `${TMDB_BASE}/movie/${tmdbId}?api_key=${apiKey}`
  const res = await fetch(url)
  if (!res.ok) return null
  const m = await res.json()
  return {
    tmdbId: m.id,
    title: m.title,
    year: m.release_date ? parseInt(m.release_date.slice(0, 4), 10) : null,
    overview: m.overview || '',
    runtime: m.runtime || null,
    genres: (m.genres || []).map(g => g.name),
    posterPath: m.poster_path,
    posterUrl: m.poster_path ? `${IMG_BASE}${m.poster_path}` : null,
  }
}
