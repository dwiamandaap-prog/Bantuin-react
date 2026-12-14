import { Link } from 'react-router-dom'
import '../styles/profile-activity.css'
import '../styles/profile-layout.css'
import '../styles/profile-settings.css'

function ProfileLayout({
  user,
  profile,
  avatarUrl,
  pageTitle,
  activeSection,
  children,
}) {
  // Menghindari error ketika data belum tersedia
  const safeUser = user ?? {}
  const safeProfile = profile ?? {}

  // Identitas pengguna
  const fullName =
    safeProfile.fullName ||
    safeUser.fullName ||
    safeUser.name ||
    'Pengguna'

  const nim = safeProfile.nim ?? safeUser.nim
  const major = safeProfile.major ?? safeUser.major

  // Foto profil
  const resolvedAvatarUrl =
    avatarUrl ||
    safeProfile.avatarUrl ||
    safeUser.avatar_url ||
    ''

  // Status verifikasi
  const isVerified = Boolean(safeUser.campus_verified)

  // Menu navigasi: 4 item pertama = grup "Profil", sisanya = "Akun & dukungan"
  const profileMenuItems = [
    {
      id: 'profile',
      label: 'Informasi Pribadi',
      icon: 'bi-person',
      to: '/profil',
    },
    {
      id: 'history',
      label: 'Riwayat Pekerjaan',
      icon: 'bi-clock-history',
      to: '/riwayat-pekerjaan',
    },
    {
      id: 'reviews',
      label: 'Ulasan Saya',
      icon: 'bi-star',
      to: '/profil/ulasan',
    },
    {
      id: 'disputes',
      label: 'Sengketa Saya',
      icon: 'bi-shield-exclamation',
      to: '/profil/sengketa',
    },
    {
      id: 'completeness',
      label: 'Kelengkapan Profil',
      icon: 'bi-person-check',
      to: '/profil/kelengkapan',
    },
    {
      id: 'settings',
      label: 'Pengaturan Akun',
      icon: 'bi-gear',
      to: '/profil/pengaturan',
    },
    {
      id: 'security',
      label: 'Keamanan Akun',
      icon: 'bi-shield-lock',
      to: '/profil/keamanan',
    },
    {
      id: 'help',
      label: 'Pusat Bantuan',
      icon: 'bi-question-circle',
      to: '/profil/bantuan',
    },
  ]

  // Komponen item menu
  function renderMenuItem(item) {
    return (
      <Link
        className={`profile-menu-item${
          activeSection === item.id ? ' active' : ''
        }`}
        to={item.to}
        aria-current={
          activeSection === item.id ? 'page' : undefined
        }
        key={item.id}
      >
        <i className={`bi ${item.icon}`}></i>
        <span>{item.label}</span>
      </Link>
    )
  }

  return (
    <div className="profile-page">

      {/* Header halaman */}
      <header className="profile-page-header">
        <h2>{pageTitle || 'Profil'}</h2>
      </header>

      <div className="profile-layout">

        {/* Sidebar profil */}
        <aside
          className="profile-side-card"
          aria-label="Informasi profil"
        >
          <div className="profile-identity">

            {/* Avatar */}
            <div className="profile-avatar-large">
              {resolvedAvatarUrl ? (
                <img
                  src={resolvedAvatarUrl}
                  alt={`Foto profil ${fullName}`}
                  className="profile-avatar-image"
                />
              ) : (
                String(fullName || 'U')
                  .trim()
                  .charAt(0)
                  .toUpperCase() || 'U'
              )}
            </div>

            {/* Nama pengguna */}
            <h3>{fullName}</h3>

            {/* NIM */}
            <p>{nim || 'NIM belum diisi'}</p>

            {/* Program studi */}
            {major && <p>{major}</p>}

            {/* Status verifikasi */}
            <span className="profile-verification">
              <i
                className={`bi ${
                  isVerified
                    ? 'bi-patch-check-fill'
                    : 'bi-exclamation-circle'
                }`}
              ></i>

              {isVerified
                ? 'Email Kampus Terverifikasi'
                : 'Email Belum Diverifikasi'}
            </span>

          </div>

          {/* Navigasi profil */}
          <nav
            className="profile-menu"
            aria-label="Menu profil"
          >
            <span className="profile-menu-label">
              Profil
            </span>

            {profileMenuItems
              .slice(0, 4)
              .map(renderMenuItem)}

            <span className="profile-menu-label">
              Akun & dukungan
            </span>

            {profileMenuItems
              .slice(4)
              .map(renderMenuItem)}

          </nav>
        </aside>

        {/* Konten halaman */}
        <section className="profile-information-card">
          {children}
        </section>

      </div>
    </div>
  )
}

export default ProfileLayout