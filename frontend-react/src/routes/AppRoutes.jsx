import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AccountSecurity from '../pages/AccountSecurity'
import AccountSettings from '../pages/AccountSettings'
import Beranda from '../pages/Beranda'
import Explore from '../pages/Explore'
import JobDetail from '../pages/JobDetail'
import Messages from '../pages/Messages'
import MyDisputes from '../pages/MyDisputes'
import MyJobs from '../pages/MyJobs'
import MyReviews from '../pages/MyReviews'
import Notifications from '../pages/Notifications'
import Profile from '../pages/Profile'
import ProfileCompleteness from '../pages/ProfileCompleteness'
import ProfileHelp from '../pages/ProfileHelp'
import PublicHome from '../pages/PublicHome'
import PublicUserProfile from '../pages/PublicUserProfile'
import Wallet from '../pages/Wallet'
import WorkHistory from '../pages/WorkHistory'

function AppRoutes({
  currentUser,
  profile,
  isAuthenticated,
  isAuthLoading,
  isPublicPreview,
  profileIsComplete,
  theme,
  onThemeChange,
  fontSize,
  onFontSizeChange,
  onEditTask,
  refreshKey,
}) {
  const location = useLocation()

  const requireAuthentication = (element) => {
    if (isAuthLoading) {
      return (
        <div className="auth-session-loading" role="status">
          Memeriksa sesi akun...
        </div>
      )
    }

    if (!isAuthenticated) {
      return <Navigate to="/login" replace state={{ from: location }} />
    }

    return element
  }

  const protectedPage = (element) => {
    if (isPublicPreview && !isAuthenticated) {
      return <Navigate to="/login" replace />
    }

    return requireAuthentication(
      !profileIsComplete
        ? <Navigate to="/profil/kelengkapan" replace />
        : element,
    )
  }

  const completenessPage = (element) =>
    isPublicPreview && !isAuthenticated
      ? <Navigate to="/login" replace />
      : requireAuthentication(element)

  return (
    <Routes>
      <Route path="/" element={<PublicHome refreshKey={refreshKey} />} />

      <Route
        path="/beranda"
        element={protectedPage(<Beranda refreshKey={refreshKey} />)}
      />

      <Route
        path="/jelajahi"
        element={<Explore isPublicPreview refreshKey={refreshKey} />}
      />

      <Route
        path="/beranda/jelajahi"
        element={protectedPage(<Explore refreshKey={refreshKey} />)}
      />

      <Route
        path="/pekerjaan/:taskId"
        element={<JobDetail onEditTask={onEditTask} refreshKey={refreshKey} />}
      />

      <Route
        path="/pekerjaan-saya"
        element={protectedPage(<MyJobs refreshKey={refreshKey} />)}
      />

      <Route
        path="/riwayat-pekerjaan"
        element={protectedPage(<WorkHistory />)}
      />

      {/* Profil publik: wajib login (BE: GET /users/{id}) */}
      <Route
        path="/pengguna/:userId"
        element={completenessPage(<PublicUserProfile />)}
      />

      <Route path="/wallet" element={protectedPage(<Wallet />)} />

      <Route path="/pesan" element={protectedPage(<Messages />)} />
      <Route path="/pesan/:conversationId" element={protectedPage(<Messages />)} />

      <Route path="/notifikasi" element={protectedPage(<Notifications />)} />

      <Route
        path="/profil"
        element={
          isPublicPreview && !isAuthenticated
            ? <Navigate to="/login" replace />
            : requireAuthentication(<Profile />)
        }
      />

      <Route
        path="/profil/kelengkapan"
        element={completenessPage(<ProfileCompleteness />)}
      />

      <Route
        path="/profil/pengaturan"
        element={protectedPage(
          <AccountSettings
            user={currentUser}
            profile={profile}
            theme={theme}
            onThemeChange={onThemeChange}
            fontSize={fontSize}
            onFontSizeChange={onFontSizeChange}
          />,
        )}
      />

      <Route
        path="/profil/keamanan"
        element={protectedPage(<AccountSecurity user={currentUser} profile={profile} />)}
      />

      <Route path="/profil/ulasan" element={protectedPage(<MyReviews />)} />
      <Route path="/profil/sengketa" element={protectedPage(<MyDisputes />)} />

      {/* Preferensi notifikasi sudah dihapus; tautan lama diarahkan ke profil. */}
      <Route path="/profil/notifikasi" element={<Navigate to="/profil" replace />} />

      <Route
        path="/profil/bantuan"
        element={protectedPage(<ProfileHelp user={currentUser} profile={profile} />)}
      />
    </Routes>
  )
}

export default AppRoutes