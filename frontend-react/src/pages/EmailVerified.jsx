import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import useCooldown from '../hooks/useCooldown'
import { useAuth } from '../hooks/useAuth'
import { resendVerificationEmail } from '../services/api'
import '../styles/auth-extra.css'

const CONTENT = {
  success: {
    icon: 'bi-patch-check-fill',
    tone: 'is-success',
    title: 'Email berhasil diverifikasi',
    text: 'Akun kampusmu sudah aktif. Sekarang kamu bisa membuat dan mengambil tugas.',
  },
  already: {
    icon: 'bi-patch-check',
    tone: 'is-success',
    title: 'Email sudah terverifikasi',
    text: 'Email kampusmu sudah diverifikasi sebelumnya. Tidak ada yang perlu dilakukan lagi.',
  },
  invalid: {
    icon: 'bi-exclamation-triangle',
    tone: 'is-warning',
    title: 'Link verifikasi tidak valid',
    text: 'Link mungkin sudah kedaluwarsa atau salah. Kirim ulang email verifikasi di bawah ini.',
  },
}

function EmailVerified() {
  const [searchParams] = useSearchParams()
  const status = CONTENT[searchParams.get('status')] ? searchParams.get('status') : 'invalid'
  const content = CONTENT[status]
  const isSuccess = status === 'success' || status === 'already'

  const { user, isAuthenticated, refreshUser } = useAuth()
  const [email, setEmail] = useState(user?.email || '')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [cooldown, startCooldown] = useCooldown()

  // Segarkan status akun agar banner "belum terverifikasi" langsung hilang.
  useEffect(() => {
    if (isAuthenticated && isSuccess) {
      refreshUser().catch((error) => console.error(error))
    }
  }, [isAuthenticated, isSuccess, refreshUser])

  useEffect(() => {
    if (user?.email) setEmail((current) => current || user.email)
  }, [user?.email])

  async function handleResend(event) {
    event.preventDefault()
    setMessage('')
    setSending(true)

    try {
      const result = await resendVerificationEmail(email.trim().toLowerCase())
      setMessage(result.message)
      startCooldown(60)
    } catch (error) {
      setMessage(error.message || 'Email verifikasi belum dapat dikirim.')
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthLayout
      title="Verifikasi Email"
      description="Status verifikasi email kampus kamu."
      switchText="Butuh bantuan?"
      switchLink="/login"
      switchLabel="Kembali ke halaman masuk"
    >
      <div className="auth-verify-hero">
        <i className={`bi ${content.icon} ${content.tone}`} aria-hidden="true"></i>
        <h3>{content.title}</h3>
        <p>{content.text}</p>
      </div>

      {isSuccess ? (
        isAuthenticated ? (
          <Link className="auth-submit-button auth-link-button" to="/beranda">
            Lanjut ke Beranda
          </Link>
        ) : (
          <Link className="auth-submit-button auth-link-button" to="/login?verified=1">
            Masuk ke Bantuin
          </Link>
        )
      ) : (
        <form className="auth-form" onSubmit={handleResend}>
          <div className="auth-field">
            <label htmlFor="verify-email">Email kampus</label>
            <input
              id="verify-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@mhs.unesa.ac.id"
              autoComplete="email"
              required
            />
          </div>

          <button
            type="submit"
            className="auth-submit-button"
            disabled={sending || cooldown > 0}
          >
            {sending
              ? 'Mengirim...'
              : cooldown > 0
                ? `Kirim ulang (${cooldown}s)`
                : 'Kirim ulang email verifikasi'}
          </button>

          {message && (
            <p className="auth-notice" role="status">
              {message}
            </p>
          )}
        </form>
      )}
    </AuthLayout>
  )
}

export default EmailVerified