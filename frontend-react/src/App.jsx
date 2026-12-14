import { useEffect, useState } from 'react'
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import CreateTaskModal from './components/CreateTaskModal'
import EmailVerificationBanner from './components/EmailVerificationBanner'
import FloatingCreateButton from './components/FloatingCreateButton'
import MobileNav from './components/MobileNav'
import RightSidebar from './components/RightSidebar'
import Sidebar from './components/Sidebar'
import TaskChatLauncher from './components/messaging/TaskChatLauncher'
import { useAuth } from './hooks/useAuth'
import { useRealtime } from './hooks/useRealtime'
import { useToast } from './hooks/useToast'
import AdminDashboard from './pages/AdminDashboard'
import EmailVerified from './pages/EmailVerified'
import ForgotPassword from './pages/ForgotPassword'
import Login from './pages/Login'
import Register from './pages/Register'
import AppRoutes from './routes/AppRoutes'
import './styles/mobile-nav.css'
import './styles/tasks.css'

const THEME_STORAGE_KEY = 'bantuin-theme'
const FONT_STORAGE_KEY = 'bantuin-font-size'

// Halaman tanpa layout aplikasi (sidebar dll.)
const AUTH_PATHS = [
  '/login',
  '/register',
  '/lupa-password',
  '/reset-password',
  '/email-verified',
]

function getSavedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return ['dark', 'light', 'system'].includes(saved) ? saved : 'system'
  } catch (error) {
    console.error('Unable to read the saved theme preference.', error)
    return 'light'
  }
}

function getSavedFontSize() {
  try {
    return window.localStorage.getItem(FONT_STORAGE_KEY) || 'medium'
  } catch {
    return 'medium'
  }
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const { unreadMessages, unreadNotifications } = useRealtime()
  const {
    user: authUser,
    profile,
    isAuthenticated,
    isLoading: isAuthLoading,
    isProfileComplete,
    isVerified,
  } = useAuth()

  const [guestPreview, setGuestPreview] = useState(
    () =>
      ['/', '/jelajahi'].includes(window.location.pathname) ||
      window.sessionStorage.getItem('bantuin.guest-mode') === 'true',
  )
  const [theme, setTheme] = useState(getSavedTheme)
  const [fontSize, setFontSize] = useState(getSavedFontSize)
  const [isMobileTopBarVisible, setIsMobileTopBarVisible] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  // Dinaikkan setelah tugas dibuat/diubah agar semua daftar & detail memuat ulang.
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const resolvedTheme =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.dataset.themePreference = theme

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.error('Unable to save the theme preference.', error)
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = () => {
      if (theme === 'system') {
        document.documentElement.dataset.theme = media.matches ? 'dark' : 'light'
      }
    }

    media.addEventListener?.('change', updateSystemTheme)
    return () => media.removeEventListener?.('change', updateSystemTheme)
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.fontSize = fontSize

    try {
      window.localStorage.setItem(FONT_STORAGE_KEY, fontSize)
    } catch (error) {
      console.error('Unable to save font preference.', error)
    }
  }, [fontSize])

  useEffect(() => {
    if (['/', '/jelajahi'].includes(location.pathname)) {
      setGuestPreview(true)
      window.sessionStorage.setItem('bantuin.guest-mode', 'true')
    } else if (
      ['/beranda', '/beranda/jelajahi', '/login', '/register'].includes(location.pathname)
    ) {
      setGuestPreview(false)
      window.sessionStorage.removeItem('bantuin.guest-mode')
    }
  }, [location.pathname])

  useEffect(() => {
    const path = location.pathname
    let title = 'Bantuin'

    if (path === '/' || path === '/beranda') title = 'Beranda'
    else if (path.includes('jelajahi')) title = 'Jelajahi'
    else if (path.startsWith('/pekerjaan/')) title = 'Detail Tugas'
    else if (path.startsWith('/pesan')) title = 'Pesan'
    else if (path === '/notifikasi') title = 'Notifikasi'
    else if (path === '/pekerjaan-saya') title = 'Pekerjaan Saya'
    else if (path === '/wallet') title = 'Wallet'
    else if (path.startsWith('/pengguna/')) title = 'Profil Pengguna'
    else if (path.startsWith('/profil/pengaturan')) title = 'Pengaturan Akun'
    else if (path.startsWith('/profil/kelengkapan')) title = 'Kelengkapan Profil'
    else if (path.startsWith('/profil/keamanan')) title = 'Keamanan Akun'
    else if (path.startsWith('/profil/ulasan')) title = 'Ulasan Saya'
    else if (path.startsWith('/profil/sengketa')) title = 'Sengketa Saya'
    else if (path.startsWith('/profil/bantuan')) title = 'Pusat Bantuan'
    else if (path.startsWith('/riwayat-pekerjaan')) title = 'Riwayat Pekerjaan'
    else if (path.startsWith('/profil')) title = 'Profil'
    else if (path === '/login') title = 'Masuk'
    else if (path === '/register') title = 'Daftar'
    else if (path === '/lupa-password' || path === '/reset-password') title = 'Pemulihan Kata Sandi'
    else if (path === '/email-verified') title = 'Verifikasi Email'
    else if (path === '/admin') title = 'Admin'

    document.title = `${title} | Bantuin`
  }, [location.pathname])

  useEffect(() => {
    let previousScrollY = window.scrollY

    function handleScroll() {
      const currentScrollY = window.scrollY
      const scrollDifference = currentScrollY - previousScrollY

      if (showCreateModal || currentScrollY <= 16 || scrollDifference < -4) {
        setIsMobileTopBarVisible(true)
      } else if (scrollDifference > 4) {
        setIsMobileTopBarVisible(false)
      }

      previousScrollY = currentScrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [showCreateModal])

  function openCreateModal() {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    if (!isProfileComplete) {
      toast.info('Lengkapi profilmu dulu sebelum meminta bantuan.')
      navigate('/profil/kelengkapan')
      return
    }

    if (!isVerified) {
      toast.error('Verifikasi email kampusmu dulu untuk membuat tugas.')
      return
    }

    setEditingTask(null)
    setIsMobileTopBarVisible(true)
    setShowCreateModal(true)
  }

  function openEditModal(task) {
    setEditingTask(task)
    setShowCreateModal(true)
  }

  function closeModal() {
    setShowCreateModal(false)
    setEditingTask(null)
  }

  function handleTaskSaved(task, { isEdit }) {
    closeModal()
    setRefreshKey((key) => key + 1)

    if (!isEdit && task?.id) {
      navigate(`/pekerjaan/${task.id}`)
    }
  }

  const isPublicPreview = guestPreview && !isAuthenticated
  const homePath = guestPreview ? '/' : '/beranda'

  function handleHomeClick(event) {
    event.preventDefault()
    setIsMobileTopBarVisible(true)

    if (location.pathname !== homePath) {
      navigate(homePath)
    }

    window.requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: 'smooth' }),
    )
  }

  const isPublicRoute =
    location.pathname === '/' ||
    location.pathname === '/jelajahi' ||
    location.pathname.startsWith('/pekerjaan/') ||
    location.pathname.startsWith('/pengguna/')

  // Halaman autentikasi dirender tanpa menunggu pemulihan sesi.
  if (AUTH_PATHS.includes(location.pathname)) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/lupa-password" element={<ForgotPassword />} />
        {/* Link reset password dari email BE mengarah ke /reset-password */}
        <Route path="/reset-password" element={<ForgotPassword />} />
        <Route path="/email-verified" element={<EmailVerified />} />
      </Routes>
    )
  }

  if (isAuthLoading && !isPublicRoute) {
    return (
      <div className="auth-session-loading" role="status" aria-live="polite">
        Memeriksa sesi akun...
      </div>
    )
  }

  if (location.pathname === '/admin') {
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />
    }

    if (!authUser?.is_admin) {
      return <Navigate to="/beranda" replace />
    }

    return <AdminDashboard />
  }

  const showVerificationBanner =
    isAuthenticated && authUser && !authUser.campus_verified

  // "+" tidak tampil di halaman tugas (diganti tombol chat), pesan, dan wallet.
  const showFab =
    isAuthenticated &&
    !isPublicPreview &&
    !showCreateModal &&
    !location.pathname.startsWith('/pekerjaan/') &&
    !['/pesan', '/wallet'].some(
      (path) => location.pathname === path || location.pathname.startsWith(`${path}/`),
    )

  return (
    <div className="app-layout">
      <Sidebar
        onCreate={openCreateModal}
        onHomeClick={handleHomeClick}
        chatCount={unreadMessages}
        notificationCount={unreadNotifications}
        publicMode={isPublicPreview}
        currentUser={authUser}
      />

      <main
        className={`main-content${isPublicPreview ? '' : ' mobile-app-content'}`}
      >
        {!isPublicPreview && (
          <div
            className={`mobile-top-bar${isMobileTopBarVisible ? '' : ' is-hidden'}`}
          >
            <strong className="mobile-top-brand">
              Bantu<span>in.</span>
            </strong>
            <NavLink
              to="/notifikasi"
              onClick={() => setIsMobileTopBarVisible(true)}
              className={({ isActive }) =>
                `mobile-top-action mobile-top-notifications${isActive ? ' active' : ''}`
              }
              aria-label={
                unreadNotifications > 0
                  ? `Notifikasi, ${unreadNotifications} belum dibaca`
                  : 'Notifikasi'
              }
              title="Notifikasi"
            >
              <i className="bi bi-bell" aria-hidden="true"></i>
              {unreadNotifications > 0 && (
                <span className="mobile-chat-count has-conversations" aria-hidden="true">
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </NavLink>
          </div>
        )}

        {showVerificationBanner && <EmailVerificationBanner />}

        <AppRoutes
          currentUser={authUser}
          profile={profile}
          isAuthenticated={isAuthenticated}
          isAuthLoading={isAuthLoading}
          isPublicPreview={isPublicPreview}
          profileIsComplete={isProfileComplete}
          theme={theme}
          onThemeChange={setTheme}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          onEditTask={openEditModal}
          refreshKey={refreshKey}
        />
      </main>

      <RightSidebar
        publicMode={isPublicPreview}
        isAuthenticated={isAuthenticated}
        refreshKey={refreshKey}
      />

      {showFab && <FloatingCreateButton onClick={openCreateModal} />}

      {isAuthenticated && !isPublicPreview && <TaskChatLauncher />}

      <MobileNav
        chatCount={unreadMessages}
        publicMode={isPublicPreview}
        onHomeClick={handleHomeClick}
        onShowTopBar={() => setIsMobileTopBarVisible(true)}
      />

      {showCreateModal && (
        <CreateTaskModal
          task={editingTask}
          onClose={closeModal}
          onSaved={handleTaskSaved}
        />
      )}
    </div>
  )
}

export default App