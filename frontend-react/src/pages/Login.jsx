import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import GoogleSignInButton from '../components/GoogleSignInButton'
import { useAuth } from '../hooks/useAuth'
import { showGoogleSection } from '../utils/google'
import '../styles/auth-extra.css'

function Login() {
  const { user, isAuthenticated, login, loginWithGoogle } = useAuth()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const emailVerified =
    new URLSearchParams(location.search).get('verified') === '1'
  const redirectTo = location.state?.from?.pathname || (user?.is_admin ? '/admin' : '/beranda')

  // Sudah login (termasuk sesi yang baru dipulihkan): langsung masuk aplikasi.
  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email.trim().toLowerCase(), password)
    } catch (err) {
      setError(
        err.errors?.email?.[0] || err.message || 'Login gagal. Silakan coba lagi.',
      )
      setLoading(false)
    }
  }

  async function handleGoogleCredential(credential) {
    setError('')
    setLoading(true)

    try {
      await loginWithGoogle(credential)
    } catch (err) {
      setError(err.message || 'Login Google gagal. Silakan coba lagi.')
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Masuk"
      description="Masuk menggunakan akun mahasiswa UNESA."
      switchText="Belum punya akun?"
      switchLink="/register"
      switchLabel="Daftar sekarang"
    >
      {emailVerified && (
        <p className="auth-notice is-success" role="status">
          Email berhasil diverifikasi. Silakan masuk ke akun Bantuin.
        </p>
      )}

      {location.state?.notice && (
        <p className="auth-notice is-success" role="status">
          {location.state.notice}
        </p>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            name="email"
            placeholder="nama@mhs.unesa.ac.id"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            name="password"
            placeholder="Masukkan password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
          <p className="auth-field-hint">
            <Link to="/lupa-password">Lupa password?</Link>
          </p>
        </div>

        {error && (
          <p className="auth-notice" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="auth-submit-button" disabled={loading}>
          {loading ? 'Sedang masuk...' : 'Masuk'}
        </button>
      </form>

      {showGoogleSection && (
        <>
          <div className="auth-divider">
            <span>atau</span>
          </div>

          <GoogleSignInButton
            text="signin_with"
            disabled={loading}
            onCredential={handleGoogleCredential}
            onError={setError}
          />
        </>
      )}

      <div className="auth-divider">
        <span>atau</span>
      </div>

      <Link className="auth-secondary-button auth-link-button" to="/">
        Jelajahi sebagai tamu
      </Link>
    </AuthLayout>
  )
}

export default Login