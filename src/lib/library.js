import { useState, useEffect } from 'react'

const LIBRARY_KEY = 'movieStoreLibrary_v1'

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    console.warn('Library load failed', e)
    return []
  }
}

export function saveLibrary(films) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(films))
  } catch (e) {
    console.warn('Library save failed', e)
  }
}

export function createFilm(partial) {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title: '',
    year: null,
    status: 'watched',
    rating: 0,
    verdict: 'mixed',
    worked: { tags: [], notes: '' },
    didnt: { tags: [], notes: '' },
    review: '',
    watchedOn: null,
    watchedWith: '',
    rewatch: false,
    streamingOn: [],
    posterPath: null,
    overview: '',
    genres: [],
    runtime: null,
    tmdbId: null,
    addedAt: now,
    updatedAt: now,
    ...partial,
  }
}

export const TAGS = ['pacing', 'performances', 'score', 'visuals', 'ending', 'writing', 'rewatchable']

export const VERDICTS = [
  { id: 'loved', label: 'Loved it' },
  { id: 'liked', label: 'Liked it' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'didnt', label: "Didn't like it" },
  { id: 'bailed', label: 'Bailed' },
]
