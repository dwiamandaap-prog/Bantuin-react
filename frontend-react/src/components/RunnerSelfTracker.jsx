import { useEffect, useState } from 'react'
import TaskLiveMap from './TaskLiveMap'
import { formatCoords, toPoint } from '../utils/geo'
import '../styles/task-live.css'
import '../styles/task-map.css'

const LOW_ACCURACY_METERS = 500

// Ditampilkan ke runner saat tugas dikerjakan: peta A/B + posisi perangkatnya sendiri.
function RunnerSelfTracker({ task }) {
  const [state, setState] = useState({ status: 'starting', position: null, message: '' })

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setState({ status: 'unsupported', position: null, message: 'Browser ini tidak mendukung lokasi.' })
      return undefined
    }

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) =>
        setState({
          status: 'active',
          position: { lat: coords.latitude, lng: coords.longitude, accuracy: Math.round(coords.accuracy) },
          message: '',
        }),
      (error) =>
        setState((current) => ({
          ...current,
          status: error.code === 1 ? 'denied' : 'error',
          message:
            error.code === 1
              ? 'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser.'
              : 'Lokasi belum dapat ditentukan. Pastikan GPS aktif.',
        })),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [])

  const { position } = state
  const point = position ? toPoint(position.lat, position.lng) : null
  const lowAccuracy = Boolean(position) && position.accuracy > LOW_ACCURACY_METERS

  return (
    <section className="live-tracker" aria-label="Posisi perangkatmu">
      <div className="live-tracker-heading">
        <h2>
          <i className="bi bi-geo-alt" aria-hidden="true"></i> Rute dan posisimu
        </h2>
        {state.status === 'active' && <span className="live-badge">GPS aktif</span>}
      </div>

      <TaskLiveMap task={task} runnerLocation={position} runnerLabel="Posisimu" />

      <p className="live-tracker-meta" role="status">
        {state.status === 'starting' && 'Menunggu sinyal GPS...'}
        {['denied', 'error', 'unsupported'].includes(state.status) && state.message}
        {state.status === 'active' &&
          'Titik biru adalah posisi menurut perangkatmu. Inilah yang dikirim ke pemilik tugas selama berbagi lokasi aktif.'}
      </p>

      {point && (
        <p className="live-coords">
          Koordinat: {formatCoords(point)} (± {position.accuracy} m)
        </p>
      )}

      {lowAccuracy && (
        <p className="live-warning" role="alert">
          Akurasi posisi rendah (± {position.accuracy} m). Perangkat ini kemungkinan memakai Wi-Fi/IP, bukan
          GPS, sehingga titikmu bisa tampil jauh dari lokasi sebenarnya. Gunakan ponsel dengan GPS aktif.
        </p>
      )}
    </section>
  )
}

export default RunnerSelfTracker