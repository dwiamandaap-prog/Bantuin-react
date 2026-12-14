import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import ProfileLayout from '../components/ProfileLayout'
import { useAuth } from '../hooks/useAuth'
import { updateProfile } from '../services/api'
import { firstErrors, validatePhone } from '../utils/authValidation'
import '../styles/auth-extra.css'
import '../styles/feed.css'

function ProfileCompleteness() {
  const { user, profile, updateUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    nim: profile.nim || '',
    major: profile.major || '',
    faculty: profile.faculty || '',
    phone: profile.phone || '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  function handleChange(event) {
    const { name, value } = event.target

    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
  }

  function renderError(field) {
    return fieldErrors[field] ? (
      <small className="form-field-error" role="alert">{fieldErrors[field]}</small>
    ) : null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    const clientErrors = {}
    if (!form.fullName.trim()) clientErrors.fullName = 'Nama lengkap wajib diisi.'
    if (!form.nim.trim()) clientErrors.nim = 'NIM wajib diisi.'
    if (!form.major.trim()) clientErrors.major = 'Program studi wajib diisi.'
    if (!form.faculty.trim()) clientErrors.faculty = 'Fakultas wajib diisi.'

    const phoneError = validatePhone(form.phone)
    if (phoneError) clientErrors.phone = phoneError

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setIsSaving(true)

    try {
      const result = await updateProfile({
        name: form.fullName.trim(),
        nim: form.nim.trim(),
        prodi: form.major.trim(),
        fakultas: form.faculty.trim(),
        phone: form.phone.trim(),
      })

      updateUser(result.user)
      navigate(location.state?.from?.pathname || '/beranda', { replace: true })
    } catch (error) {
      // Nama field BE -> nama field form
      const serverErrors = firstErrors(error.errors)
      const mapped = {
        fullName: serverErrors.name,
        nim: serverErrors.nim,
        major: serverErrors.prodi,
        faculty: serverErrors.fakultas,
        phone: serverErrors.phone,
      }

      if (Object.values(mapped).some(Boolean)) {
        setFieldErrors(mapped)
      } else {
        setErrorMessage(error.message || 'Profil gagal disimpan. Silakan coba kembali.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ProfileLayout
      user={user}
      profile={profile}
      pageTitle="Lengkapi Profil"
      activeSection="completeness"
    >
      <div className="profile-information-header">
        <div>
          <h3>Lengkapi Data Diri</h3>
          <p>
            Lengkapi informasi mahasiswa sebelum mulai menggunakan
            fitur utama Bantuin.
          </p>
        </div>
      </div>

      <div className="profile-completion-notice">
        <i className="bi bi-info-circle"></i>
        <span>
          Nama lengkap, NIM, program studi, fakultas, dan nomor telepon wajib
          diisi. Foto profil bersifat opsional dan dapat ditambahkan nanti.
        </span>
      </div>

      <form className="profile-form" onSubmit={handleSubmit} noValidate>
        <div className="profile-form-grid">
          <label>
            <span>Nama Lengkap *</span>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Masukkan nama lengkap"
              maxLength={255}
              disabled={isSaving}
            />
            {renderError('fullName')}
          </label>

          <label>
            <span>NIM *</span>
            <input
              type="text"
              name="nim"
              value={form.nim}
              onChange={handleChange}
              placeholder="Masukkan NIM"
              maxLength={20}
              inputMode="numeric"
              disabled={isSaving}
            />
            {renderError('nim')}
          </label>

          <label>
            <span>Program Studi *</span>
            <input
              type="text"
              name="major"
              value={form.major}
              onChange={handleChange}
              placeholder="Contoh: Teknik Informatika"
              maxLength={100}
              disabled={isSaving}
            />
            {renderError('major')}
          </label>

          <label>
            <span>Fakultas *</span>
            <input
              type="text"
              name="faculty"
              value={form.faculty}
              onChange={handleChange}
              placeholder="Contoh: Fakultas Teknik"
              maxLength={100}
              disabled={isSaving}
            />
            {renderError('faculty')}
          </label>

          <label>
            <span>Nomor Telepon *</span>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Contoh: 081234567890"
              maxLength={20}
              autoComplete="tel"
              disabled={isSaving}
            />
            {renderError('phone')}
          </label>

          <label className="profile-email-field">
            <span>Email Kampus</span>
            <input
              type="email"
              value={profile.email || user.email || ''}
              readOnly
              disabled
            />
          </label>
        </div>

        <p className="profile-email-note">
          Email mengikuti akun yang digunakan saat registrasi dan
          tidak perlu diisi ulang.
        </p>

        {errorMessage && (
          <p role="alert" className="form-field-error" style={{ marginTop: '16px' }}>
            {errorMessage}
          </p>
        )}

        <div className="profile-form-actions">
          <button type="submit" className="profile-save-button" disabled={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan dan Lanjutkan'}
          </button>
        </div>
      </form>
    </ProfileLayout>
  )
}

export default ProfileCompleteness