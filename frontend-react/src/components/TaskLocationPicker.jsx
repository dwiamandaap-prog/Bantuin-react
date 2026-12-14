import { useEffect, useMemo } from 'react'
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { defaultMarkerIcon } from '../utils/leafletIcon'

// Titik awal peta: Surabaya (sekitar kampus UNESA Ketintang)
const DEFAULT_CENTER = [-7.3145, 112.7276]

function MapCamera({ center, zoom }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, zoom)
  }, [map, center, zoom])

  return null
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick({
        lat: Number(event.latlng.lat.toFixed(7)),
        lng: Number(event.latlng.lng.toFixed(7)),
      })
    },
  })

  return null
}

function TaskLocationPicker({ pickup, dropoff, target, onPick }) {
  const focused = target === 'pickup' ? pickup : dropoff
  const focus = focused || pickup || dropoff

  const center = useMemo(
    () => (focus ? [focus.lat, focus.lng] : DEFAULT_CENTER),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [focus?.lat, focus?.lng],
  )

  return (
    <div className="location-map-container">
      <MapContainer
        center={center}
        zoom={focus ? 16 : 14}
        scrollWheelZoom
        style={{ width: '100%', height: '320px', borderRadius: '12px' }}
      >
        <MapCamera center={center} zoom={focus ? 16 : 14} />
        <MapClickHandler onPick={onPick} />

        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={defaultMarkerIcon}>
            <Popup>
              <strong>Lokasi pengambilan</strong>
            </Popup>
          </Marker>
        )}

        {dropoff && (
          <Marker position={[dropoff.lat, dropoff.lng]} icon={defaultMarkerIcon}>
            <Popup>
              <strong>Lokasi tujuan</strong>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}

export default TaskLocationPicker