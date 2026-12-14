import { useState } from 'react'
import useCooldown from '../hooks/useCooldown'
import { useAuth } from '../hooks/useAuth'
import { resendMyVerificationEmail } from '../services/api'
import '../styles/auth-extra.css'

function EmailVerificationBanner() {
  const { user, refreshUser } = useAuth()
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [cooldown, startCooldown] = useCooldown()

  async function handleResend() {
    setMessage('')
    setSending(true)

    try {
      const result = await resendMyVerificationEmail()
      setMessage(result.message || 'Email verifikasi sudah dikirim ulang.')
      startCooldown(60)
    } catch (error) {
      setMessage(error.message || 'Email verifikasi belum dapat dikirim.')
    } finally {
      setSending(false)
    }
  }

  async function handleRefresh() {
    setMessage('')
    setChecking(true)

    try {
      const refreshed = await refreshUser()
      if (!refreshed.campus_verified) {
        setMessage('Email belum terverifikasi. Klik link di email kampusmu terlebih dahulu.')
      }
    } catch (error) {
      setMessage(error.message || 'Status belum dapat diperiksa.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="email-verification-banner" role="status">
      <i className="bi bi-envelope-exclamation" aria-hidden="true"></i>
      <span>
        Email kampus <strong>{user?.email}</strong> belum terverifikasi. Kamu belum
        bisa membuat atau mengambil tugas sampai email diverifikasi.
      </span>
      <button type="button" onClick={handleResend} disabled={sending || cooldown > 0}>
        {sending ? 'Mengirim...' : cooldown > 0 ? `Kirim ulang (${cooldown}s)` : 'Kirim ulang email'}
      </button>
      <button type="button" onClick={handleRefresh} disabled={checking}>
        {checking ? 'Memeriksa...' : 'Saya sudah verifikasi'}
      </button>
      {message && <small>{message}</small>}
    </div>
  )
}

export default EmailVerificationBanner