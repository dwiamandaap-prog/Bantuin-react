import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { forgotPassword, resetPassword } from '../services/api'
import {
  UNIVERSITY_EMAIL_PATTERN,
  UNIVERSITY_EMAIL_TITLE,
  firstErrors,
  validatePasswordStrength,
} from '../utils/authValidation'
import '../styles/auth-extra.css'

function ForgotPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice('')
    setError('')
    setFieldErrors({})

    if (token) {
      const strengthError = validatePasswordStrength(password)
      if (strengthError) {
        setFieldErrors({ password: strengthError })
        return
      }
      if (password !== passwordConfirmation) {
        setFieldErrors({ password_confirmation: 'Konfirmasi password tidak sama.' })
        return
      }
    }

    setLoading(true)

    try {
      if (token) {
        await resetPassword({
          token,
          email: email.trim().toLowerCase(),
          password,
          password_confirmation: passwordConfirmation,
        })
        setNotice('Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.')
        setDone(true)
      } else {
        const result = await forgotPassword(email.trim().toLowerCase())
        setNotice(result.message)
      }
    } catch (requestError) {
      const serverErrors = firstErrors(requestError.errors)

      if (Object.keys(serverErrors).length > 0) {
        setFieldErrors(serverErrors)
      } else {
        setError(requestError.message || 'Permintaan gagal. Coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title={token ? 'Buat kata sandi baru' : 'Lupa kata sandi?'}
      description={
        token
          ? 'Masukkan kata sandi baru untuk akun Bantuin kamu.'
          : 'Masukkan email kampusmu. Kami akan mengirim tautan untuk membuat kata sandi baru.'
      }
      switchText="Ingat kata sandi?"
      switchLink="/login"
      switchLabel="Kembali masuk"
    >
      {!done && (
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="reset-email">Email kampus UNESA</label>
            <input
              id="reset-email"
              autoComplete="email"
              name="email"
              type="email"
              placeholder="nama@mhs.unesa.ac.id"
              pattern={UNIVERSITY_EMAIL_PATTERN}
              title={UNIVERSITY_EMAIL_TITLE}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              required
              readOnly={Boolean(token)}
            />
            {fieldErrors.email && (
              <p className="auth-field-error" role="alert">{fieldErrors.email}</p>
            )}
          </div>

          {token && (
            <>
              <div className="auth-field">
                <label htmlFor="reset-password">Kata sandi baru</label>
                <input
                  id="reset-password"
                  autoComplete="new-password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  required
                />
                {fieldErrors.password ? (
                  <p className="auth-field-error" role="alert">{fieldErrors.password}</p>
                ) : (
                  <p className="auth-field-hint">
                    Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.
                  </p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reset-password-confirmation">Konfirmasi kata sandi</label>
                <input
                  id="reset-password-confirmation"
                  autoComplete="new-password"
                  name="password_confirmation"
                  type="password"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.password_confirmation)}
                  required
                />
                {fieldErrors.password_confirmation && (
                  <p className="auth-field-error" role="alert">
                    {fieldErrors.password_confirmation}
                  </p>
                )}
              </div>
            </>
          )}

          {error && <p className="auth-notice" role="alert">{error}</p>}

          <button type="submit" className="auth-submit-button" disabled={loading}>
            {loading
              ? 'Memproses...'
              : token
                ? 'Simpan kata sandi baru'
                : 'Kirim tautan pemulihan'}
          </button>
        </form>
      )}

      {notice && (
        <p className="auth-notice is-success" role="status" aria-live="polite">
          <i className="bi bi-info-circle"></i>
          <span>
            {notice}
            {done && (
              <>
                {' '}
                <Link to="/login">Masuk sekarang</Link>
              </>
            )}
          </span>
        </p>
      )}
    </AuthLayout>
  )
}

export default ForgotPassword