import { useState } from 'react'
import { searchPlaces } from '../services/geocodeApi'
import '../styles/campus.css'

function MapSearchBox({ campus, targetLabel, onSelect }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | ready | empty | error
  const [message, setMessage] = useState('')

  async function handleSearch() {
    const trimmed = query.trim()

    if (trimmed.length < 3) {
      setStatus('error')
      setMessage('Ketik minimal 3 karakter, mis. “Gedung A10”.')
      return
    }

    setStatus('loading')
    setMessage('')

    try {
      const places = await searchPlaces(trimmed, campus)

      setResults(places)
      setStatus(places.length > 0 ? 'ready' : 'empty')
    } catch (error) {
      setResults([])
      setStatus('error')
      setMessage(error.message || 'Pencarian lokasi gagal.')
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleSearch()
    }
  }

  function handlePick(place) {
    onSelect(place)
    setResults([])
    setStatus('idle')
    setQuery('')
  }

  return (
    <div className="map-search">
      <label htmlFor="map-search-input" className="map-search-label">
        Cari tempat untuk titik <strong>{targetLabel}</strong>
      </label>

      <div className="map-search-row">
        <input
          id="map-search-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Contoh: Gedung A10, Perpustakaan, Kantin"
          autoComplete="off"
        />
        <button type="button" onClick={handleSearch} disabled={status === 'loading'}>
          <i className="bi bi-search" aria-hidden="true"></i>
          {status === 'loading' ? 'Mencari...' : 'Cari'}
        </button>
      </div>

      {!campus && (
        <small className="map-search-hint">
          Pilih kampus dulu agar hasil pencarian lebih tepat.
        </small>
      )}

      {status === 'empty' && (
        <p className="map-search-empty" role="status">
          Tempat tidak ditemukan. Coba kata kunci lain, atau klik langsung titik di peta.
        </p>
      )}

      {status === 'error' && message && (
        <p className="map-search-empty is-error" role="alert">{message}</p>
      )}

      {status === 'ready' && (
        <ul className="map-search-results" role="listbox" aria-label="Hasil pencarian tempat">
          {results.map((place) => (
            <li key={`${place.lat},${place.lng},${place.label}`}>
              <button type="button" role="option" aria-selected="false" onClick={() => handlePick(place)}>
                <i className="bi bi-geo-alt-fill" aria-hidden="true"></i>
                <span>
                  <strong>{place.name}</strong>
                  <small>{place.label}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default MapSearchBox