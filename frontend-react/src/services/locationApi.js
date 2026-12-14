import http from './http'

// Pelaksana mengirim posisinya (tersimpan sementara di cache server).
export function updateRunnerLocation(taskId, { lat, lng, accuracy }) {
  return http.post(`/tasks/${encodeURIComponent(taskId)}/location`, {
    lat,
    lng,
    accuracy: accuracy != null ? Math.round(accuracy) : undefined,
  })
}

// Requester membaca posisi terakhir pelaksana.
// -> { active, location: { lat, lng, accuracy, updated_at, seconds_ago,
//      distance_to_pickup_m, distance_to_dropoff_m, distance_to_target_m } | null }
export async function getRunnerLocation(taskId) {
  // `_t` mencegah jawaban lama dari cache HTTP perantara.
  const result = await http.get(`/tasks/${encodeURIComponent(taskId)}/location`, {
    params: { _t: Date.now() },
  })
  return result.data
}