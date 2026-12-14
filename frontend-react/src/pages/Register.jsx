import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import GoogleSignInButton from '../components/GoogleSignInButton'
import useCooldown from '../hooks/useCooldown'
import { useAuth } from '../hooks/useAuth'
import {
  register as registerApi,
  resendVerificationEmail,
} from '../services/api'
import { firstErrors, validateRegistration } from '../utils/authValidation'
import { showGoogleSection } from '../utils/google'
import '../styles/auth-extra.css'

const INITIAL_FORM = {
  name: '',
  phone: '',
  email: '',
  password: '',
  passwordConfirmation: '',
}

function Register() {
  const { isAuthenticated, loginWithGoogle } = useAuth()

  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [cooldown, startCooldown] = useCooldown()

  // Daftar lewat Google langsung membuat sesi -> masuk aplikasi.
  if (isAuthenticated && !registered) {
    return <Navigate to="/beranda" replace />
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function renderError(field) {
    return fieldErrors[field] ? (
      <p className="auth-field-error" role="alert">{fieldErrors[field]}</p>
    ) : null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const clientErrors = validateRegistration(form)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setLoading(true)

    try {
      await registerApi({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        password_confirmation: form.passwordConfirmation,
      })

      setRegistered(true)
      startCooldown(60)
    } catch (err) {
      const serverErrors = firstErrors(err.errors)

      if (Object.keys(serverErrors).length > 0) {
        setFieldErrors(serverErrors)
      } else {
        setError(err.message || 'Pendaftaran gagal. Silakan coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleCredential(credential) {
    setError('')
    setLoading(true)

    try {
      await loginWithGoogle(credential)
    } catch (err) {
      setError(err.message || 'Pendaftaran Google gagal. Silakan coba lagi.')
      setLoading(false)
    }
  }

  async function handleResend() {
    setResendMessage('')
    setResendLoading(true)

    try {
      const result = await resendVerificationEmail(form.email.trim().toLowerCase())
      setResendMessage(result.message)
      startCooldown(60)
    } catch (err) {
      setResendMessage(err.message || 'Email verifikasi belum dapat dikirim.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <AuthLayout
      title={registered ? 'Cek Email Kampus' : 'Daftar'}
      description={
        registered
          ? 'Satu langkah lagi untuk mengaktifkan akun Bantuin.'
          : 'Buat akun menggunakan email mahasiswa UNESA.'
      }
      switchText="Sudah punya akun?"
      switchLink="/login"
      switchLabel="Masuk"
    >
      {registered ? (
        <div className="auth-form">
          <p className="auth-notice is-success" role="status">
            Pendaftaran berhasil. Kami mengirim link verifikasi ke{' '}
            <strong>{form.email.trim().toLowerCase()}</strong>. Buka email tersebut
            (cek juga folder spam), lalu klik tombol Verifikasi Email. Link berlaku 60 menit.
          </p>

          <button
            type="button"
            className="auth-submit-button"
            onClick={handleResend}
            disabled={resendLoading || cooldown > 0}
          >
            {resendLoading
              ? 'Mengirim ulang...'
              : cooldown > 0
                ? `Kirim ulang email verifikasi (${cooldown}s)`
                : 'Kirim ulang email verifikasi'}
          </button>

          {resendMessage && (
            <p className="auth-notice" role="status">
              {resendMessage}
            </p>
          )}
        </div>
      ) : (
        <>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="register-name">Nama lengkap</label>
              <input
                id="register-name"
                type="text"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                placeholder="Masukkan nama lengkap"
                autoComplete="name"
                maxLength={255}
                aria-invalid={Boolean(fieldErrors.name)}
                required
              />
              {renderError('name')}
            </div>

            <div className="auth-field">
              <label htmlFor="register-phone">Nomor telepon</label>
              <input
                id="register-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value)}
                placeholder="Contoh: 081234567890"
                autoComplete="tel"
                maxLength={20}
                aria-invalid={Boolean(fieldErrors.phone)}
                required
              />
              {renderError('phone')}
            </div>

            <div className="auth-field">
              <label htmlFor="register-email">Email kampus</label>
              <input
                id="register-email"
                type="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                placeholder="nama@mhs.unesa.ac.id"
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
                required
              />
              {fieldErrors.email ? (
                renderError('email')
              ) : (
                <p className="auth-field-hint">
                  Gunakan email @mhs.unesa.ac.id (mahasiswa) atau @unesa.ac.id (civitas).
                </p>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                value={form.password}
                onChange={(event) => updateField('password', event.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              {fieldErrors.password ? (
                renderError('password')
              ) : (
                <p className="auth-field-hint">
                  Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.
                </p>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="register-password-confirmation">
                Konfirmasi password
              </label>
              <input
                id="register-password-confirmation"
                type="password"
                value={form.passwordConfirmation}
                onChange={(event) =>
                  updateField('passwordConfirmation', event.target.value)
                }
                placeholder="Ulangi password"
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password_confirmation)}
                required
              />
              {renderError('password_confirmation')}
            </div>

            {error && (
              <p className="auth-notice" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="auth-submit-button" disabled={loading}>
              {loading ? 'Mendaftarkan akun...' : 'Daftar'}
            </button>
          </form>

          {showGoogleSection && (
            <>
              <div className="auth-divider">
                <span>atau</span>
              </div>

              <GoogleSignInButton
                text="signup_with"
                disabled={loading}
                onCredential={handleGoogleCredential}
                onError={setError}
              />
            </>
          )}
        </>
      )}
    </AuthLayout>
  )
}

export default Register