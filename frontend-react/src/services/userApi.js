import http from './http'

// GET /users/{id} -> profil publik (tanpa email, HP, NIM, saldo)
export async function getPublicProfile(userId) {
  const result = await http.get(`/users/${encodeURIComponent(userId)}`)
  return result.data
}