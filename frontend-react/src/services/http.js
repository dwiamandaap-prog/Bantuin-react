import axios from 'axios'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const TOKEN_STORAGE_KEY = 'bantuin.api-token'

// Dipancarkan ke window saat server menjawab 401 padahal user membawa token
// (token kedaluwarsa/dicabut). AuthContext (Fase 2) mendengarkan event ini.
export const UNAUTHORIZED_EVENT = 'bantuin:unauthorized'

// ---------- Token ----------

export function setAuthToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token autentikasi tidak valid.')
  }
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function clearAuthToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    /* abaikan: penyimpanan tidak tersedia */
  }
}

// ---------- Error ----------

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null, payload = null, cause } = {}) {
    super(message, { cause })
    this.name = 'ApiError'
    this.status = status
    this.errors = errors // { field: ['pesan', ...] } untuk 422
    this.payload = payload
  }
}

function fallbackMessage(status) {
  if (status === 401) return 'Sesi berakhir. Silakan login kembali.'
  if (status === 403) return 'Anda tidak memiliki akses untuk aksi ini.'
  if (status === 404) return 'Data tidak ditemukan.'
  if (status === 409) return 'Terjadi konflik data. Muat ulang lalu coba lagi.'
  if (status === 422) return 'Data yang dikirim tidak valid.'
  if (status === 429) return 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.'
  if (status >= 500) return 'Terjadi kesalahan pada server.'
  return 'Permintaan ke server gagal.'
}

// ---------- Instance ----------

const http = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 20000,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Respons sukses: langsung kembalikan payload Laravel { status, message, data }.
http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Request dibatalkan lewat AbortController: biarkan lolos apa adanya.
    if (axios.isCancel(error)) return Promise.reject(error)

    if (error.response) {
      const { status, data } = error.response
      const payload = typeof data === 'object' && data !== null ? data : null

      if (status === 401 && getAuthToken()) {
        clearAuthToken()
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
      }

      return Promise.reject(
        new ApiError(payload?.message || fallbackMessage(status), {
          status,
          errors: payload?.data?.errors || payload?.errors || null,
          payload,
          cause: error,
        }),
      )
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiError('Server terlalu lama merespons. Coba lagi.', { cause: error }),
      )
    }

    return Promise.reject(
      new ApiError(
        'Tidak dapat terhubung ke server. Pastikan backend berjalan dan koneksi internet aktif.',
        { cause: error },
      ),
    )
  },
)

export default http