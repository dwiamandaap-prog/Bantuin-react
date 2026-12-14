import { useEffect, useState } from 'react'
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { dropoffIcon, pickupIcon, runnerIcon } from '../utils/leafletIcon'
import { formatCoords, osmLink, toPoint } from '../utils/geo'
import '../styles/task-live.css'
import '../styles/task-map.css'

// Menyesuaikan tampilan saat titik berubah / runner pertama muncul / tombol "Lihat semua".
function FitBounds({ points, fitKey, signal }) {
  const map = useMap()

  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) map.setView(points[0], 16)
    else map.fitBounds(points, { padding: [40, 40], maxZoom: 17 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey, signal])

  return null
}

// Mengikuti runner saat aktif; geser manual otomatis mematikan mode ikuti.
function RunnerFollower({ runner, follow, onUserDrag }) {
  const map = useMap()

  useMapEvents({ dragstart: onUserDrag })

  useEffect(() => {
    if (follow && runner) map.panTo(runner, { animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, follow, runner?.[0], runner?.[1]])

  return null
}

function PointPopup({ title, label, point }) {
  return (
    <Popup>
      <strong>{title}</strong>
      {label ? <><br />{label}</> : null}
      <br />
      <small>{formatCoords(point)}</small>
      <br />
      <a href={osmLink(point)} target="_blank" rel="noreferrer">Buka di OpenStreetMap</a>
    </Popup>
  )
}

/**
 * Peta tugas: titik A (Pengambilan), titik B (tujuan), dan posisi runner bila ada.
 * runnerLocation: { lat, lng, accuracy? }
 */
function TaskLiveMap({ task, runnerLocation = null, runnerLabel = 'Posisi pelaksana', height = 320 }) {
  const [fitSignal, setFitSignal] = useState(0)
  const [follow, setFollow] = useState(false)

  const pickup = toPoint(task.pickup_lat, task.pickup_lng)
  const dropoff = toPoint(task.dropoff_lat, task.dropoff_lng)
  const runner = runnerLocation ? toPoint(runnerLocation.lat, runnerLocation.lng) : null

  const points = [pickup, dropoff, runner].filter(Boolean)
  const fitKey = JSON.stringify([pickup, dropoff, Boolean(runner)])

  if (points.length === 0) return null

  const accuracy = Number(runnerLocation?.accuracy) || 0

  return (
    <>
      <div className="task-map-wrap">
        <div className="task-map-toolbar">
          <button type="button" onClick={() => { setFollow(false); setFitSignal((value) => value + 1) }}>
            <i className="bi bi-arrows-fullscreen" aria-hidden="true"></i> Lihat semua
          </button>
          {runner && (
            <button
              type="button"
              className={follow ? 'is-on' : ''}
              aria-pressed={follow}
              onClick={() => setFollow((value) => !value)}
            >
              <i className="bi bi-crosshair" aria-hidden="true"></i> Ikuti
            </button>
          )}
        </div>

        <div className="task-map-container">
          <MapContainer
            center={points[0]}
            zoom={15}
            scrollWheelZoom={false}
            style={{ height: `${height}px`, width: '100%', borderRadius: '12px' }}
          >
            <FitBounds points={points} fitKey={fitKey} signal={fitSignal} />
            <RunnerFollower runner={runner} follow={follow} onUserDrag={() => setFollow(false)} />

            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {pickup && dropoff && (
              <Polyline positions={[pickup, dropoff]} pathOptions={{ color: '#7a8f82', weight: 3, dashArray: '6 8' }} />
            )}

            {pickup && (
              <Marker position={pickup} icon={pickupIcon}>
                <PointPopup title="Titik A · Pengambilan" label={task.pickup_label} point={pickup} />
              </Marker>
            )}

            {dropoff && (
              <Marker position={dropoff} icon={dropoffIcon}>
                <PointPopup title="Titik B · Tujuan" label={task.dropoff_label} point={dropoff} />
              </Marker>
            )}

            {runner && accuracy > 30 && (
              <Circle
                center={runner}
                radius={Math.min(accuracy, 5000)}
                pathOptions={{ color: '#2563eb', weight: 1, fillOpacity: 0.08 }}
              />
            )}

            {runner && (
              <Marker position={runner} icon={runnerIcon} zIndexOffset={1000}>
                <Popup>
                  <strong>{runnerLabel}</strong>
                  <br />
                  <small>{formatCoords(runner)}</small>
                  {accuracy ? <><br />Akurasi ± {accuracy} m</> : null}
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      </div>

      <div className="task-map-legend" aria-label="Keterangan peta">
        {pickup && (
          <span><i className="legend-dot" style={{ background: '#245b43' }}>A</i> Pengambilan</span>
        )}
        {dropoff && (
          <span><i className="legend-dot" style={{ background: '#e69a42' }}>B</i> Tujuan</span>
        )}
        {runner && (
          <span><i className="legend-dot is-runner"></i> {runnerLabel}</span>
        )}
      </div>
    </>
  )
}

export default TaskLiveMap