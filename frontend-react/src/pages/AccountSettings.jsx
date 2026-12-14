
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import ProfileLayout from '../components/ProfileLayout'
import ProfileSectionContent from '../components/ProfileSectionContent'
import '../styles/feed.css'

function AccountSettings({
  user: userProp,
  profile: profileProp,
  theme = 'system',
  onThemeChange,
  fontSize = 'medium',
  onFontSizeChange,
}) {
  // Ambil data autentikasi
  const auth = useAuth() ?? {}

  // Pastikan user dan profile selalu berupa object
  const user = userProp ?? auth.user ?? {}
  const profile = profileProp ?? auth.profile ?? {}

  // Handler perubahan tema
  function handleThemeChange(event) {
    if (typeof onThemeChange === 'function') {
      onThemeChange(event.target.value)
    }
  }

  // Handler perubahan ukuran tulisan
  function handleFontSizeChange(value) {
    if (typeof onFontSizeChange === 'function') {
      onFontSizeChange(value)
    }
  }

  return (
    <ProfileLayout
      user={user}
      profile={profile}
      pageTitle="Pengaturan Akun"
      activeSection="settings"
    >

      {/* Informasi akun */}
      <ProfileSectionContent
        title="Informasi akun"
        description="Identitas akun yang digunakan di Bantuin."
      >
        <dl className="profile-account-details">

          <div>
            <dt>Jenis akun</dt>
            <dd>
              {user.is_admin ? 'Admin' : 'Mahasiswa'}
            </dd>
          </div>

          <div>
            <dt>Email akun</dt>
            <dd>
              {profile.email || 'Belum diisi'}
            </dd>
          </div>

          <div>
            <dt>Status email</dt>
            <dd>
              {user.campus_verified
                ? 'Terverifikasi'
                : 'Belum terverifikasi'}
            </dd>
          </div>

          <div>
            <dt>NIM</dt>
            <dd>
              {profile.nim || 'Belum diisi'}
            </dd>
          </div>

          <div>
            <dt>Nomor telepon</dt>
            <dd>
              {profile.phone || 'Belum diisi'}
            </dd>
          </div>

        </dl>

        <p className="profile-settings-note">
          Untuk mengubah nama, NIM, program studi, fakultas,
          atau nomor telepon, gunakan Informasi Pribadi.
          Email kampus tidak dapat diubah.
        </p>

        <Link
          className="profile-settings-link-button"
          to="/profil"
        >
          Buka Informasi Pribadi
        </Link>

      </ProfileSectionContent>

      {/* Pengaturan tampilan */}
      <ProfileSectionContent
        title="Tampilan"
        description="Sesuaikan tema dan ukuran tulisan Bantuin dengan preferensimu."
      >
        <div className="profile-notification-options">

          {/* Pengaturan tema */}
          <div className="profile-notification-option theme-setting-option">

            <span>
              <strong>Tema aplikasi</strong>
              <small>
                Terang, gelap, atau mengikuti pengaturan perangkat.
              </small>
            </span>

            <select
              className="appearance-select"
              value={theme}
              onChange={handleThemeChange}
              aria-label="Tema aplikasi"
            >
              <option value="light">Terang</option>
              <option value="dark">Gelap</option>
              <option value="system">Ikuti Sistem</option>
            </select>

          </div>

          {/* Pengaturan ukuran tulisan */}
          <div className="profile-notification-option font-size-setting-option">

            <span>
              <strong>Ukuran teks</strong>
              <small>
                Atur ukuran tulisan di seluruh halaman.
              </small>
            </span>

            <div
              className="font-size-options"
              role="group"
              aria-label="Ukuran teks"
            >
              {[
                ['small', 'Kecil'],
                ['medium', 'Sedang'],
                ['large', 'Besar'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={
                    fontSize === value ? 'active' : ''
                  }
                  aria-pressed={fontSize === value}
                  onClick={() => handleFontSizeChange(value)}
                >
                  {label}
                </button>
              ))}
            </div>

          </div>

        </div>
      </ProfileSectionContent>

    </ProfileLayout>
  )
}

export default AccountSettings
