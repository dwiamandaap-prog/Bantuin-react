const clientKey = (import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '').trim()
const isProduction = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION === 'true'

const SNAP_URL = isProduction
  ? 'https://app.midtrans.com/snap/snap.js'
  : 'https://app.sandbox.midtrans.com/snap/snap.js'

// Placeholder "ISI_..." dianggap belum dikonfigurasi.
export const isMidtransConfigured = clientKey !== '' && !/^ISI_/i.test(clientKey)

let scriptPromise = null

export function loadSnap() {
  if (window.snap) return Promise.resolve(window.snap)

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SNAP_URL
      script.async = true
      script.setAttribute('data-client-key', clientKey)
      script.onload = () => resolve(window.snap)
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Gagal memuat jendela pembayaran Midtrans.'))
      }
      document.head.appendChild(script)
    })
  }

  return scriptPromise
}

/**
 * Membuka popup pembayaran Snap. Selalu resolve (tidak reject) dengan
 * { outcome: 'success' | 'pending' | 'error' | 'closed' }.
 * Status akhir tetap ditentukan server: panggil syncTaskPayment() sesudahnya.
 */
export async function payWithSnap(snapToken) {
  if (!isMidtransConfigured) {
    throw new Error('Pembayaran belum dikonfigurasi. Isi VITE_MIDTRANS_CLIENT_KEY di file .env.')
  }

  const snap = await loadSnap()

  return new Promise((resolve) => {
    snap.pay(snapToken, {
      onSuccess: (result) => resolve({ outcome: 'success', result }),
      onPending: (result) => resolve({ outcome: 'pending', result }),
      onError: (result) => resolve({ outcome: 'error', result }),
      onClose: () => resolve({ outcome: 'closed' }),
    })
  })
}