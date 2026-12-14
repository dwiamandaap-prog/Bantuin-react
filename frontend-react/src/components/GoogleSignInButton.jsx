import { useEffect, useRef, useState } from 'react'
import {
  GOOGLE_CLIENT_ID,
  isGoogleLoginConfigured,
  loadGoogleIdentityScript,
} from '../utils/google'
import '../styles/auth-extra.css'

// Tombol resmi Google Identity Services. `onCredential` menerima ID token (JWT)
// yang dikirim ke POST /auth/google.
function GoogleSignInButton({
  onCredential,
  onError,
  text = 'signin_with', // 'signin_with' | 'signup_with' | 'continue_with'
  disabled = false,
}) {
  const containerRef = useRef(null)
  const credentialHandlerRef = useRef(onCredential)
  const errorHandlerRef = useRef(onError)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    credentialHandlerRef.current = onCredential
    errorHandlerRef.current = onError
  }, [onCredential, onError])

  useEffect(() => {
    if (!isGoogleLoginConfigured) return undefined

    let cancelled = false

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !containerRef.current) return

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response?.credential) {
              credentialHandlerRef.current?.(response.credential)
            } else {
              errorHandlerRef.current?.('Login Google dibatalkan.')
            }
          },
        })

        const width = Math.min(
          400,
          Math.max(220, containerRef.current.offsetWidth || 320),
        )

        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'center',
          locale: 'id',
          width,
        })
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [text])

  // Belum dikonfigurasi: tombol nonaktif + petunjuk (hanya muncul di mode dev).
  if (!isGoogleLoginConfigured) {
    if (!import.meta.env.DEV) return null

    return (
      <div>
        <button type="button" className="auth-google-button" disabled>
          <i className="bi bi-google" aria-hidden="true"></i>
          Lanjutkan dengan Google
        </button>
        <p className="auth-google-hint">
          Belum aktif. Isi VITE_GOOGLE_CLIENT_ID di file .env frontend.
        </p>
      </div>
    )
  }

  if (loadFailed) {
    return (
      <p className="auth-google-hint" role="alert">
        Google Sign-In tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.
      </p>
    )
  }

  return (
    <div
      ref={containerRef}
      className={`auth-google-slot${disabled ? ' is-disabled' : ''}`}
      aria-busy={disabled}
    />
  )
}

export default GoogleSignInButton