import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import '../styles/sidebar.css'

function Sidebar({
  onHomeClick,
  chatCount = 0,
  notificationCount = 0,
  currentUser,
  publicMode = false,
}) {
  const [collapsed, setCollapsed] = useState(
    () =>
      window.localStorage.getItem('bantuin-sidebar-collapsed') === 'true',
  )
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef(null)

  useEffect(() => {
    if (!accountMenuOpen) return undefined

    function handlePointerDown(event) {
      if (!accountMenuRef.current?.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountMenuOpen])

  const getLinkClass = ({ isActive }) =>
    `sidebar-link${isActive ? ' active' : ''}`

  const userName =
    currentUser?.fullName ||
    currentUser?.name ||
    'Pengguna Bantuin'

  const userInitial = userName.trim().charAt(0).toUpperCase() || 'U'
  const avatarUrl = currentUser?.avatar_url || currentUser?.avatarUrl || ''
  const isAdmin = Boolean(currentUser?.is_admin)

  function toggleCollapsed() {
    setCollapsed((value) => {
      window.localStorage.setItem(
        'bantuin-sidebar-collapsed',
        String(!value),
      )

      return !value
    })
  }

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <div className="sidebar-topline">
        <Link
          className="sidebar-brand"
          to={publicMode ? '/' : '/beranda'}
          onClick={onHomeClick}
          title="Bantuin"
        >
          <img src="/favicon.svg" alt="" />

          {!collapsed && (
            <span className="sidebar-brand-text">
              Bantu<span>in.</span>
            </span>
          )}
        </Link>

        <button
          className="sidebar-collapse-button"
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
        >
          <i
            className={`bi ${
              collapsed ? 'bi-chevron-right' : 'bi-chevron-left'
            }`}
          />
        </button>
      </div>

      <nav className="sidebar-menu" aria-label="Navigasi utama">
        <NavLink
          to={publicMode ? '/' : '/beranda'}
          end
          onClick={onHomeClick}
          className={getLinkClass}
          title="Beranda"
        >
          <i className="bi bi-house-door" />
          <span>Beranda</span>
        </NavLink>

        <NavLink
          to={publicMode ? '/jelajahi' : '/beranda/jelajahi'}
          className={getLinkClass}
          title="Jelajahi"
        >
          <i className="bi bi-search" />
          <span>Jelajahi</span>
        </NavLink>

        {!publicMode && (
          <>
            <NavLink
              to="/pesan"
              className={getLinkClass}
              title="Pesan"
            >
              <i className="bi bi-chat-dots" />
              <span>Pesan</span>
              <span
                className={`nav-count-badge${
                  chatCount ? ' has-conversations' : ''
                }`}
              >
                {chatCount > 99 ? '99+' : chatCount}
              </span>
            </NavLink>

            <NavLink
              to="/notifikasi"
              className={getLinkClass}
              title="Notifikasi"
            >
              <i className="bi bi-bell" />
              <span>Notifikasi</span>
              {notificationCount > 0 && (
                <span className="nav-count-badge has-conversations">
                  {notificationCount > 99 ? '99+' : notificationCount}
                </span>
              )}
            </NavLink>

            <NavLink
              to="/pekerjaan-saya"
              className={getLinkClass}
              title="Pekerjaan Saya"
            >
              <i className="bi bi-briefcase" />
              <span>Pekerjaan Saya</span>
            </NavLink>

            <NavLink
              to="/wallet"
              className={getLinkClass}
              title="Wallet"
            >
              <i className="bi bi-wallet2" />
              <span>Wallet</span>
            </NavLink>

            {/* Khusus admin: pintu masuk ke panel pengelolaan */}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `sidebar-link sidebar-admin-link${isActive ? ' active' : ''}`
                }
                title="Panel Admin"
              >
                <i className="bi bi-shield-lock" />
                <span>Panel Admin</span>
              </NavLink>
            )}
          </>
        )}
      </nav>

      {publicMode ? (
        <div className="sidebar-public-actions">
          <Link className="sidebar-public-login" to="/login">
            Masuk
          </Link>

          <Link className="create-job-button" to="/register">
            <i className="bi bi-person-plus" />
            Daftar
          </Link>
        </div>
      ) : (
        <div className="sidebar-user-wrap" ref={accountMenuRef}>
          <div className="sidebar-user">
            <Link
              to="/profil"
              className="user-profile-link"
              title="Buka profil"
            >
              <span className="user-avatar">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`Foto profil ${userName}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: '50%',
                      display: 'block',
                    }}
                  />
                ) : (
                  userInitial
                )}
              </span>
            </Link>

            {!collapsed && (
              <Link
                to="/profil"
                className="user-info"
                title="Buka profil"
              >
                <strong>{userName}</strong>
                <span>{isAdmin ? 'Administrator' : 'Mahasiswa UNESA'}</span>
              </Link>
            )}

            <button
              className="sidebar-user-menu-button"
              type="button"
              aria-label="Menu akun"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
              title="Menu akun"
            >
              <i className="bi bi-three-dots" />
            </button>
          </div>

          {accountMenuOpen && (
            <div className="sidebar-account-menu">
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setAccountMenuOpen(false)}
                >
                  <i className="bi bi-shield-lock" />
                  Panel Admin
                </Link>
              )}

              <Link
                to="/profil"
                onClick={() => setAccountMenuOpen(false)}
              >
                <i className="bi bi-person" />
                Lihat akun
              </Link>

              <Link
                to="/profil/pengaturan"
                onClick={() => setAccountMenuOpen(false)}
              >
                <i className="bi bi-gear" />
                Pengaturan akun
              </Link>
            </div>
          )}

        </div>
      )}
    </aside>
  )
}

export default Sidebar