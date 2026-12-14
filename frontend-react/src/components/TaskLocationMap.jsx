import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import { defaultMarkerIcon } from '../utils/leafletIcon'

function toCoordinate(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function TaskLocationMap({ task }) {
  const pickupLat = toCoordinate(task?.pickup_lat ?? task?.pickupLat)
  const pickupLng = toCoordinate(task?.pickup_lng ?? task?.pickupLng)

  if (pickupLat == null || pickupLng == null) {
    return (
      <div className="chat-map-empty">
        <i className="bi bi-geo-alt"></i>
        <p>Koordinat lokasi Pengambilan belum tersedia.</p>
      </div>
    )
  }

  const dropoffLat = toCoordinate(task?.dropoff_lat ?? task?.dropoffLat)
  const dropoffLng = toCoordinate(task?.dropoff_lng ?? task?.dropoffLng)
  const hasDropoff = dropoffLat != null && dropoffLng != null

  return (
    <div className="task-map-container">
      <MapContainer
        center={[pickupLat, pickupLng]}
        zoom={15}
        scrollWheelZoom={false}
        style={{ height: '300px', width: '100%', borderRadius: '12px' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[pickupLat, pickupLng]} icon={defaultMarkerIcon}>
          <Popup>
            <strong>Lokasi Pengambilan</strong>
            <br />
            {task.pickup_label || 'Lokasi Pengambilan'}
          </Popup>
        </Marker>

        {hasDropoff && (
          <Marker position={[dropoffLat, dropoffLng]} icon={defaultMarkerIcon}>
            <Popup>
              <strong>Lokasi tujuan</strong>
              <br />
              {task.dropoff_label || 'Lokasi tujuan'}
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}

export default TaskLocationMap