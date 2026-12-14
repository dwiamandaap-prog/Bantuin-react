import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileLayout from '../components/ProfileLayout'
import { useAuth } from '../hooks/useAuth'
import {
  getMyTasks,
  updateProfile,
  updateProfilePhoto,
} from '../services/api'
import { firstErrors, validatePhone } from '../utils/authValidation'
import '../styles/auth-extra.css'
import '../styles/feed.css'

function Profile() {
  const { user, profile, updateUser, logout } = useAuth()
  const navigate = useNavigate()

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [draft, setDraft] = useState(profile)
  const [createdCount, setCreatedCount] = useState(null)

  const fileInputRef = useRef(null)
  const avatarUrl = profile.avatarUrl || ''

  useEffect(() => {
    if (!isEditing) setDraft(profile)
  }, [profile, isEditing])

  // Total tugas yang pernah dibuat (sebagai requester).
  useEffect(() => {
    let active = true

    getMyTasks('requester')
      .then(({ pagination, tasks }) => {
        if (active) setCreatedCount(pagination?.total ?? tasks.length)
      })
      .catch((error) => console.error('Gagal memuat ringkasan tugas:', error))

    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    setIsLoggingOut(true)
    await logout()
    navigate('/login', { replace: true })
  }

  function startEditing() {
    setDraft(profile)
    setErrorMessage('')
    setSuccessMessage('')
    setFieldErrors({})
    setIsEditing(true)
  }

  function cancelEditing() {
    setDraft(profile)
    setErrorMessage('')
    setFieldErrors({})
    setIsEditing(false)
  }

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function renderError(field) {
    return fieldErrors[field] ? (
      <small className="form-field-error" role="alert">{fieldErrors[field]}</small>
    ) : null
  }

  async function saveProfile(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const phoneError = validatePhone(draft.phone)
    if (phoneError) {
      setFieldErrors({ phone: phoneError })
      return
    }

    setIsSaving(true)

    try {
      const result = await updateProfile({
        name: draft.fullName.trim(),
        nim: draft.nim.trim(),
        prodi: draft.major.trim(),
        fakultas: draft.faculty.trim(),
        phone: draft.phone.trim(),
      })

      updateUser(result.user)
      setIsEditing(false)
      setSuccessMessage(result.message || 'Profil berhasil diperbarui.')
    } catch (error) {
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
        setErrorMessage(error.message || 'Profil gagal diperbarui.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setErrorMessage('')
    setSuccessMessage('')

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Pilih foto berformat JPG, PNG, atau WEBP.')
      event.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Ukuran foto maksimal 2 MB.')
      event.target.value = ''
      return
    }

    setIsUploading(true)

    try {
      const result = await updateProfilePhoto(file)

      updateUser({
        avatar_url: result.user.avatar_url,
        avatar_path: result.user.avatar_path,
      })
      setSuccessMessage(result.message || 'Foto profil berhasil diperbarui.')
    } catch (error) {
      const serverErrors = firstErrors(error.errors)
      setErrorMessage(serverErrors.avatar || error.message || 'Foto profil gagal diunggah.')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const trustScore = Number(user.trust_score)

  return (
    <ProfileLayout
      user={user}
      profile={profile}
      avatarUrl={avatarUrl}
      pageTitle="Profil Saya"
      activeSection="profile"
    >
      <div className="profile-information-header">
        <div>
          <h3>Informasi Pribadi</h3>
          <p>Informasi identitas akun mahasiswa.</p>
        </div>

        {!isEditing && (
          <button type="button" className="profile-edit-button" onClick={startEditing}>
            <i className="bi bi-pencil"></i>
            Edit Profil
          </button>
        )}
      </div>

      <section className="profile-photo-section">
        <div className="profile-photo-preview">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Foto profil" className="profile-photo-image" />
          ) : (
            <span>
              {(profile.fullName || user.name || 'U').trim().charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div className="profile-photo-details">
          <strong>Foto Profil</strong>
          <p>Format JPG, PNG, atau WEBP. Maksimal 2 MB.</p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            hidden
          />

          <button
            type="button"
            className="profile-edit-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <i className="bi bi-camera"></i>
            {isUploading ? 'Mengunggah...' : 'Ubah Foto'}
          </button>
        </div>
      </section>

      {successMessage && (
        <p role="status" className="security-inline-message is-success" style={{ marginBottom: '16px' }}>
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p role="alert" className="security-inline-message is-error" style={{ marginBottom: '16px' }}>
          {errorMessage}
        </p>
      )}

      <form className="profile-form" onSubmit={saveProfile} noValidate>
        <div className="profile-form-grid">
          <label>
            <span>Nama Lengkap</span>
            <input
              type="text"
              value={isEditing ? draft.fullName : profile.fullName}
              onChange={(event) => updateDraft('fullName', event.target.value)}
              disabled={!isEditing || isSaving}
              maxLength={255}
            />
            {renderError('fullName')}
          </label>

          <label>
            <span>NIM</span>
            <input
              type="text"
              value={isEditing ? draft.nim : profile.nim}
              onChange={(event) => updateDraft('nim', event.target.value)}
              disabled={!isEditing || isSaving}
              maxLength={20}
            />
            {renderError('nim')}
          </label>

          <label>
            <span>Program Studi</span>
            <input
              type="text"
              value={isEditing ? draft.major : profile.major}
              onChange={(event) => updateDraft('major', event.target.value)}
              disabled={!isEditing || isSaving}
              maxLength={100}
            />
            {renderError('major')}
          </label>

          <label>
            <span>Fakultas</span>
            <input
              type="text"
              value={isEditing ? draft.faculty : profile.faculty}
              onChange={(event) => updateDraft('faculty', event.target.value)}
              disabled={!isEditing || isSaving}
              maxLength={100}
            />
            {renderError('faculty')}
          </label>

          <label>
            <span>Nomor Telepon</span>
            <input
              type="tel"
              value={isEditing ? draft.phone : profile.phone}
              onChange={(event) => updateDraft('phone', event.target.value)}
              disabled={!isEditing || isSaving}
              maxLength={20}
            />
            {renderError('phone')}
          </label>

          <label className="profile-email-field">
            <span>Email Kampus</span>
            <input type="email" value={profile.email} disabled readOnly />
          </label>
        </div>

        <p className="profile-email-note">
          Email institusi digunakan sebagai identitas akun dan tidak dapat
          diubah melalui halaman profil.
        </p>

        {isEditing && (
          <div className="profile-form-actions">
            <button
              type="button"
              className="profile-cancel-button"
              onClick={cancelEditing}
              disabled={isSaving}
            >
              Batal
            </button>

            <button type="submit" className="profile-save-button" disabled={isSaving}>
              {isSaving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        )}
      </form>

      <section className="profile-activity" aria-labelledby="profile-activity-title">
        <div className="profile-activity-heading">
          <h3 id="profile-activity-title">Ringkasan Aktivitas</h3>
          <p>Aktivitas akunmu di Bantuin.</p>
        </div>

        <div className="profile-activity-grid">
          <article className="profile-activity-card">
            <i className="bi bi-check2-circle"></i>
            <strong>{user.completed_tasks_count ?? 0}</strong>
            <span>Tugas selesai dikerjakan</span>
          </article>

          <article className="profile-activity-card">
            <i className="bi bi-star"></i>
            <strong>{Number.isFinite(trustScore) ? trustScore.toFixed(0) : '-'}</strong>
            <span>Skor kepercayaan</span>
          </article>

          <article className="profile-activity-card">
            <i className="bi bi-briefcase"></i>
            <strong>{createdCount ?? '-'}</strong>
            <span>Tugas dibuat</span>
          </article>
        </div>
      </section>

      <section className="profile-logout-section">
        <div>
          <h3>Keluar dari Akun</h3>
          <p>Keluar dari sesi Bantuin di perangkat ini.</p>
        </div>
        <button
          className="profile-logout-button"
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          <i className="bi bi-box-arrow-right" />
          {isLoggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </section>
    </ProfileLayout>
  )
}

export default Profile