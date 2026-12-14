import http from './http'

// -> [{ name, label, lat, lng, type }]
export async function searchPlaces(query, campus) {
  const result = await http.get('/geocode', {
    params: { q: query, campus: campus || undefined },
  })

  return Array.isArray(result.data) ? result.data : []
}