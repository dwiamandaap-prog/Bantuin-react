// Samakan dengan radius default TaskClaimService::markDelivered() di BE.
export const DELIVERY_RADIUS_METERS = 100

export function toNumber(value) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

// -> [lat, lng] atau null
export function toPoint(lat, lng) {
  const parsedLat = toNumber(lat)
  const parsedLng = toNumber(lng)
  return parsedLat == null || parsedLng == null ? null : [parsedLat, parsedLng]
}

// Haversine, hasil dalam meter
export function distanceMeters([lat1, lng1], [lat2, lng2]) {
  const radius = 6371000
  const toRad = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2

  return Math.round(radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function formatDistance(meters) {
  if (meters == null) return ''
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`
}

// Jarak dari BE (route_distance_km, satuan km) -> teks, atau '' bila tidak ada.
export function formatRouteDistance(km) {
  const value = toNumber(km)
  if (value == null) return ''
  return formatDistance(Math.round(value * 1000))
}

export function formatCoords([lat, lng]) {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
}

export function osmLink([lat, lng]) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`
}