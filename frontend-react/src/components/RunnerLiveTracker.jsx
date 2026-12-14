import { useCallback, useEffect, useState } from 'react'
import TaskLiveMap from './TaskLiveMap'
import useAutoRefresh from '../hooks/useAutoRefresh'
import { getRunnerLocation } from '../services/locationApi'
import { distanceMeters, formatCoords, formatDistance, osmLink, toPoint } from '../utils/geo'
import '../styles/task-live.css'
import '../styles/task-map.css'

const LOW_ACCURACY_METERS = 500

function formatAge(seconds) {
  if (seconds < 10) return 'baru saja'
  if (seconds < 60) return `${seconds} detik lalu`
  return `${Math.floor(seconds / 60)} menit lalu`
}

// Ditampilkan ke requester saat tugas berstatus "dikerjakan".
function RunnerLiveTracker({ task }) {
  const [info, setInfo] = useState({ state: 'loading', location: null, fetchedAt: 0, message: '' })
  const [now, setNow] = useState(() => Date.now())

  const fetchLocation = useCallback(async () => {
    try {
      const data = await getRunnerLocation(task.id)

      setInfo({
        state: data.location ? 'live' : data.active ? 'waiting' : 'inactive',
        location: data.location,
        fetchedAt: Date.now(),
        message: '',
      })
    } catch (error) {
      setInfo((current) => ({ ...current, state: 'error', message: error.message }))
    }
  }, [task.id])

  useEffect(() => {
    fetchLocation()
  }, [fetchLocation])

  useAutoRefresh(fetchLocation, { intervalMs: 5000 })

  // Detak 1 detik agar "x detik lalu" terus berjalan di antara dua polling.
  useEffect(() => {
    if (info.state !== 'live') return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [info.state])

  const { location } = info
  const age = location ? Math.round(location.seconds_ago + (now - info.fetchedAt) / 1000) : 0
  const isStale = Boolean(location) && age >= 60
  const lowAccuracy = Boolean(location) && Number(location.accuracy) > LOW_ACCURACY_METERS

  const runnerPoint = location ? toPoint(location.lat, location.lng) : null
  const pickup = toPoint(task.pickup_lat, task.pickup_lng)
  const dropoff = toPoint(task.dropoff_lat, task.dropoff_lng)
  const toPickup = runnerPoint && pickup ? distanceMeters(runnerPoint, pickup) : location?.distance_to_pickup_m
  const toDropoff = runnerPoint && dropoff ? distanceMeters(runnerPoint, dropoff) : location?.distance_to_dropoff_m

  return (
    <section className="live-tracker" aria-label="Pelacakan lokasi pelaksana">
      <div className="live-tracker-heading">
        <h2>
          <i className="bi bi-broadcast" aria-hidden="true"></i> Posisi pelaksana
        </h2>
        {info.state === 'live' && (
          <span className={`live-badge${isStale ? ' is-stale' : ''}`}>
            {isStale ? 'Sinyal lemah' : 'Langsung'}
          </span>
        )}
      </div>

      <TaskLiveMap task={task} runnerLocation={location} />

      <p className="live-tracker-meta" role="status">
        {info.state === 'loading' && 'Memuat posisi pelaksana...'}
        {info.state === 'waiting' &&
          'Pelaksana belum membagikan lokasi. Posisinya akan muncul di peta begitu ia mengaktifkan lokasi.'}
        {info.state === 'inactive' && 'Pelacakan tidak aktif.'}
        {info.state === 'error' && `Posisi belum dapat dimuat: ${info.message}`}
        {info.state === 'live' && (
          <>
            Diperbarui {formatAge(age)}
            {toPickup != null && ` · ${formatDistance(toPickup)} dari titik A (Pengambilan)`}
            {toDropoff != null && ` · ${formatDistance(toDropoff)} dari titik B (tujuan)`}
            {isStale && ' · posisi terakhir sudah lama, pelaksana mungkin kehilangan sinyal.'}
          </>
        )}
      </p>

      {info.state === 'live' && runnerPoint && (
        <p className="live-coords">
          Koordinat: {formatCoords(runnerPoint)}
          {location.accuracy ? ` (± ${location.accuracy} m)` : ''}
          <a href={osmLink(runnerPoint)} target="_blank" rel="noreferrer">Buka di peta</a>
        </p>
      )}

      {lowAccuracy && (
        <p className="live-warning" role="alert">
          Akurasi posisi rendah (± {location.accuracy} m). Perangkat pelaksana kemungkinan tidak memakai GPS
          (misalnya laptop yang mengandalkan Wi-Fi/IP), sehingga titik bisa meleset jauh dari lokasi sebenarnya.
          Minta pelaksana memakai ponsel dengan GPS aktif.
        </p>
      )}
    </section>
  )
}

export default RunnerLiveTracker