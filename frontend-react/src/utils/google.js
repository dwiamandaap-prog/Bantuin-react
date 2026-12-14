const rawClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

export const GOOGLE_CLIENT_ID = rawClientId

// Placeholder "ISI_..." dianggap belum dikonfigurasi.
export const isGoogleLoginConfigured =
  rawClientId !== '' && !/^ISI_/i.test(rawClientId)

// Tampilkan bagian Google: selalu saat dikonfigurasi; saat dev tetap tampil
// (nonaktif) sebagai pengingat untuk mengisi Client ID.
export const showGoogleSection = isGoogleLoginConfigured || import.meta.env.DEV

let scriptPromise = null

export function loadGoogleIdentityScript() {
  if (window.google?.accounts?.id) return Promise.resolve()

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Gagal memuat Google Sign-In.'))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}