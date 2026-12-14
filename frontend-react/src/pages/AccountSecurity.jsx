
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import ProfileLayout from '../components/ProfileLayout'
import ProfileSectionContent from '../components/ProfileSectionContent'

import useCooldown from '../hooks/useCooldown'
import { useAuth } from '../hooks/useAuth'

import { resendMyVerificationEmail } from '../services/api'

import {
  changePassword,
  getAccountSecurity,
  logoutOtherDevices,
} from '../services/accountApi'

import {
  firstErrors,
  validatePasswordStrength,
} from '../utils/authValidation'

import '../styles/auth-extra.css'
import '../styles/feed.css'

// Form password awal
const EMPTY_FORM = {
  currentPassword: '',
  password: '',
  passwordConfirmation: '',
}

function AccountSecurity() {
  // Ambil data autentikasi dengan aman
  const auth = useAuth() ?? {}

  const user = auth.user ?? {}
  const profile = auth.profile ?? {}
  const refreshUser = auth.refreshUser

  // State informasi keamanan
  const [security, setSecurity] = useState(null)
  const [loadError, setLoadError] = useState('')

  // State verifikasi email
  const [verifyMessage, setVerifyMessage] = useState('')
  const [verifySending, setVerifySending] = useState(false)

  const [cooldown, startCooldown] = useCooldown()

  // State form password
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})

  const [passwordMessage, setPasswordMessage] = useState({
    type: '',
    text: '',
  })

  const [passwordSaving, setPasswordSaving] = useState(false)

  // State sesi login
  const [sessionMessage, setSessionMessage] = useState({
    type: '',
    text: '',
  })

  const [sessionLoading, setSessionLoading] = useState(false)

  // Memuat informasi keamanan akun
  const loadSecurity = useCallback(async () => {
    try {
      const data = await getAccountSecurity()

      setSecurity(data ?? null)
      setLoadError('')
    } catch (error) {
      setLoadError(
        error?.message || 'Status keamanan belum dapat dimuat.'
      )
    }
  }, [])

  // Jalankan ketika komponen pertama kali dimuat
  useEffect(() => {
    loadSecurity()
  }, [loadSecurity])

  // Kirim ulang email verifikasi
  async function handleResendVerification() {
    setVerifyMessage('')
    setVerifySending(true)

    try {
      const result = await resendMyVerificationEmail()

      setVerifyMessage(
        result?.message || 'Email verifikasi sudah dikirim ulang.'
      )

      startCooldown(60)
    } catch (error) {
      setVerifyMessage(
        error?.message || 'Email verifikasi belum dapat dikirim.'
      )
    } finally {
      setVerifySending(false)
    }
  }

  // Perbarui status verifikasi email
  async function handleRefreshStatus() {
    setVerifyMessage('')

    if (typeof refreshUser !== 'function') {
      setVerifyMessage(
        'Fitur pembaruan status akun belum tersedia.'
      )
      return
    }

    try {
      const refreshed = await refreshUser()

      await loadSecurity()

      const verified = Boolean(
        refreshed?.user?.campus_verified ??
        refreshed?.campus_verified ??
        user.campus_verified
      )

      setVerifyMessage(
        verified
          ? 'Email kamu sudah terverifikasi.'
          : 'Email belum terverifikasi. Klik link di email kampusmu terlebih dahulu.'
      )
    } catch (error) {
      setVerifyMessage(
        error?.message || 'Status belum dapat diperiksa.'
      )
    }
  }

  // Memperbarui nilai form
  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }))
  }

  // Submit perubahan password
  async function handlePasswordSubmit(event) {
    event.preventDefault()

    setPasswordMessage({
      type: '',
      text: '',
    })

    const hasPassword = security?.has_password !== false

    const clientErrors = {}

    // Validasi password saat ini
    if (hasPassword && !form.currentPassword) {
      clientErrors.currentPassword =
        'Password saat ini wajib diisi.'
    }

    // Validasi kekuatan password baru
    const strengthError = validatePasswordStrength(
      form.password
    )

    if (strengthError) {
      clientErrors.password = strengthError
    } else if (
      form.password !== form.passwordConfirmation
    ) {
      clientErrors.passwordConfirmation =
        'Konfirmasi password tidak sama.'
    }

    // Jika ada error validasi, hentikan proses
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setPasswordSaving(true)

    try {
      const result = await changePassword(form)

      setPasswordMessage({
        type: 'success',
        text: result?.message || 'Password berhasil diubah.',
      })

      setForm(EMPTY_FORM)
      setFieldErrors({})

      await loadSecurity()
    } catch (error) {
      const serverErrors = firstErrors(error?.errors)

      const mapped = {
        currentPassword: serverErrors.current_password,
        password: serverErrors.password,
      }

      if (Object.values(mapped).some(Boolean)) {
        setFieldErrors(mapped)
      } else {
        setPasswordMessage({
          type: 'error',
          text: error?.message || 'Password gagal diubah.',
        })
      }
    } finally {
      setPasswordSaving(false)
    }
  }

  // Keluar dari perangkat lain
  async function handleLogoutOthers() {
    setSessionMessage({
      type: '',
      text: '',
    })

    setSessionLoading(true)

    try {
      const result = await logoutOtherDevices()

      setSessionMessage({
        type: 'success',
        text: result?.message || 'Berhasil keluar dari perangkat lain.',
      })

      await loadSecurity()
    } catch (error) {
      setSessionMessage({
        type: 'error',
        text: error?.message || 'Gagal keluar dari perangkat lain.',
      })
    } finally {
      setSessionLoading(false)
    }
  }

  // Status akun
  const isVerified = Boolean(user.campus_verified)

  const hasPassword = security?.has_password !== false

  return (
    <ProfileLayout
      user={user}
      profile={profile}
      pageTitle="Keamanan Akun"
      activeSection="security"
    >

      {/* STATUS AKUN */}
      <ProfileSectionContent
        title="Status akun"
        description="Pastikan akunmu terverifikasi dan terlindungi."
      >

        {loadError && (
          <p
            className="security-inline-message is-error"
            role="alert"
          >
            {loadError}
          </p>
        )}

        <ul className="security-status-list">

          {/* Email kampus */}
          <li>
            <span>
              Email kampus
              <br />
              <small>
                {profile.email || 'Belum diisi'}
              </small>
            </span>

            <span
              className={`security-badge ${
                isVerified ? 'is-ok' : 'is-warn'
              }`}
            >
              {isVerified
                ? 'Terverifikasi'
                : 'Belum terverifikasi'}
            </span>
          </li>

          {/* Google */}
          <li>
            <span>Login dengan Google</span>

            <span
              className={`security-badge ${
                security?.google_linked ? 'is-ok' : ''
              }`}
            >
              {security
                ? security.google_linked
                  ? 'Terhubung'
                  : 'Tidak terhubung'
                : '...'}
            </span>
          </li>

          {/* Password */}
          <li>
            <span>Password</span>

            <span
              className={`security-badge ${
                hasPassword ? 'is-ok' : 'is-warn'
              }`}
            >
              {security
                ? security.has_password
                  ? 'Sudah dibuat'
                  : 'Belum dibuat'
                : '...'}
            </span>
          </li>

          {/* Sesi login */}
          <li>
            <span>Sesi login aktif</span>

            <span className="security-badge">
              {security
                ? `${security.active_sessions} perangkat`
                : '...'}
            </span>
          </li>

        </ul>

        {/* Tombol verifikasi email */}
        {!isVerified && (
          <>
            <button
              type="button"
              className="profile-settings-link-button"
              onClick={handleResendVerification}
              disabled={verifySending || cooldown > 0}
            >
              <i className="bi bi-envelope"></i>

              {verifySending
                ? 'Mengirim...'
                : cooldown > 0
                  ? `Kirim ulang email verifikasi (${cooldown}s)`
                  : 'Kirim ulang email verifikasi'}
            </button>

            {' '}

            <button
              type="button"
              className="profile-settings-link-button"
              onClick={handleRefreshStatus}
            >
              <i className="bi bi-arrow-clockwise"></i>
              Saya sudah verifikasi
            </button>
          </>
        )}

        {/* Pesan verifikasi */}
        {verifyMessage && (
          <p
            className="security-inline-message"
            role="status"
          >
            {verifyMessage}
          </p>
        )}

      </ProfileSectionContent>

      {/* UBAH PASSWORD */}
      <ProfileSectionContent
        title={hasPassword ? 'Ubah password' : 'Buat password'}
        description={
          hasPassword
            ? 'Ganti password secara berkala. Setelah diubah, perangkat lain akan otomatis keluar.'
            : 'Akunmu terdaftar lewat Google. Buat password agar bisa masuk dengan email dan password juga.'
        }
      >

        <form
          className="security-form"
          onSubmit={handlePasswordSubmit}
          noValidate
        >

          {/* Password saat ini */}
          {hasPassword && (
            <label>
              Password saat ini

              <input
                type="password"
                value={form.currentPassword}
                onChange={(event) =>
                  updateForm(
                    'currentPassword',
                    event.target.value
                  )
                }
                autoComplete="current-password"
                disabled={passwordSaving}
              />

              {fieldErrors.currentPassword && (
                <small
                  className="form-field-error"
                  role="alert"
                >
                  {fieldErrors.currentPassword}
                </small>
              )}
            </label>
          )}

          {/* Password baru */}
          <label>
            Password baru

            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                updateForm('password', event.target.value)
              }
              autoComplete="new-password"
              disabled={passwordSaving}
            />

            {fieldErrors.password ? (
              <small
                className="form-field-error"
                role="alert"
              >
                {fieldErrors.password}
              </small>
            ) : (
              <small>
                Minimal 8 karakter dengan huruf besar,
                huruf kecil, dan angka.
              </small>
            )}
          </label>

          {/* Konfirmasi password */}
          <label>
            Konfirmasi password baru

            <input
              type="password"
              value={form.passwordConfirmation}
              onChange={(event) =>
                updateForm(
                  'passwordConfirmation',
                  event.target.value
                )
              }
              autoComplete="new-password"
              disabled={passwordSaving}
            />

            {fieldErrors.passwordConfirmation && (
              <small
                className="form-field-error"
                role="alert"
              >
                {fieldErrors.passwordConfirmation}
              </small>
            )}
          </label>

          {/* Tombol simpan */}
          <div>
            <button
              type="submit"
              className="profile-save-button"
              disabled={passwordSaving}
            >
              {passwordSaving
                ? 'Menyimpan...'
                : hasPassword
                  ? 'Simpan password baru'
                  : 'Buat password'}
            </button>
          </div>

          {/* Pesan hasil */}
          {passwordMessage.text && (
            <p
              className={`security-inline-message is-${passwordMessage.type}`}
              role={
                passwordMessage.type === 'error'
                  ? 'alert'
                  : 'status'
              }
            >
              {passwordMessage.text}
            </p>
          )}

        </form>

        <p className="profile-settings-note">
          Lupa password saat ini?{' '}
          <Link to="/lupa-password">
            Pulihkan lewat email
          </Link>.
        </p>

      </ProfileSectionContent>

      {/* SESI LOGIN */}
      <ProfileSectionContent
        title="Sesi login"
        description="Keluar dari semua perangkat lain jika kamu merasa akunmu dipakai orang lain."
      >

        <button
          type="button"
          className="profile-settings-link-button"
          onClick={handleLogoutOthers}
          disabled={
            sessionLoading ||
            (security !== null &&
              security.active_sessions <= 1)
          }
        >
          <i className="bi bi-box-arrow-right"></i>

          {sessionLoading
            ? 'Memproses...'
            : 'Keluar dari perangkat lain'}
        </button>

        {/* Pesan hasil */}
        {sessionMessage.text && (
          <p
            className={`security-inline-message is-${sessionMessage.type}`}
            role={
              sessionMessage.type === 'error'
                ? 'alert'
                : 'status'
            }
          >
            {sessionMessage.text}
          </p>
        )}

      </ProfileSectionContent>

    </ProfileLayout>
  )
}

export default AccountSecurity
