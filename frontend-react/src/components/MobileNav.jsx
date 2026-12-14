
import { NavLink } from 'react-router-dom'

function MobileNav({
  chatCount,
  publicMode = false,
  onHomeClick,
  onShowTopBar = () => {},
}) {
  if (publicMode) {
    return (
      <nav
        className="mobile-nav public-mobile-nav"
        aria-label="Navigasi publik"
      >
        <NavLink
          to="/"
          end
          aria-label="Beranda"
          title="Beranda"
          onClick={onHomeClick}
          className={({ isActive }) =>
            `mobile-nav-item${isActive ? ' active' : ''}`
          }
        >
          {({ isActive }) => (
            <i className={`bi ${isActive ? 'bi-house-door-fill' : 'bi-house-door'}`}></i>
          )}
        </NavLink>
        <NavLink
          to="/jelajahi"
          aria-label="Jelajahi"
          title="Jelajahi"
          className={({ isActive }) =>
            `mobile-nav-item${isActive ? ' active' : ''}`
          }
        >
          <i className="bi bi-search"></i>
        </NavLink>
        <NavLink
          to="/login"
          aria-label="Masuk"
          title="Masuk"
          className={({ isActive }) =>
            `mobile-nav-item${isActive ? ' active' : ''}`
          }
        >
          <i className="bi bi-box-arrow-in-right"></i>
        </NavLink>
        <NavLink
          to="/register"
          aria-label="Daftar"
          title="Daftar"
          className={({ isActive }) =>
            `mobile-nav-item${isActive ? ' active' : ''}`
          }
        >
          <i className="bi bi-person-plus"></i>
        </NavLink>
      </nav>
    )
  }

  return (
    <nav className="mobile-nav" aria-label="Navigasi utama">
      <NavLink
        to="/beranda"
        end
        aria-label="Beranda"
        title="Beranda"
        onClick={onHomeClick}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        {({ isActive }) => (
          <i className={`bi ${isActive ? 'bi-house-door-fill' : 'bi-house-door'}`}></i>
        )}
      </NavLink>

      <NavLink
        to="/pekerjaan-saya"
        aria-label="Pekerjaan Saya"
        title="Pekerjaan Saya"
        onClick={onShowTopBar}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        {({ isActive }) => (
          <i className={`bi ${isActive ? 'bi-briefcase-fill' : 'bi-briefcase'}`}></i>
        )}
      </NavLink>

      <NavLink
        to="/pesan"
        aria-label={`Pesan, ${chatCount} percakapan tersedia`}
        title="Pesan"
        onClick={onShowTopBar}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        {({ isActive }) => (
          <span className="mobile-nav-icon-wrap">
            <i
              className={`bi ${isActive ? 'bi-chat-dots-fill' : 'bi-chat-dots'}`}
            ></i>
            {chatCount > 0 && (
              <span className="mobile-chat-count has-conversations" aria-hidden="true">
                {chatCount > 99 ? '99+' : chatCount}
              </span>
            )}
          </span>
        )}
      </NavLink>

      <NavLink
        to="/beranda/jelajahi"
        aria-label="Pencarian"
        title="Pencarian"
        onClick={onShowTopBar}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        <i className="bi bi-search"></i>
      </NavLink>

      <NavLink
        to="/wallet"
        aria-label="Wallet"
        title="Wallet"
        onClick={onShowTopBar}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        <i className="bi bi-wallet2"></i>
      </NavLink>

      <NavLink
        to="/profil"
        aria-label="Profil"
        title="Profil"
        onClick={onShowTopBar}
        className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
      >
        <i className="bi bi-person-circle"></i>
      </NavLink>
    </nav>
  )
}

export default MobileNav
