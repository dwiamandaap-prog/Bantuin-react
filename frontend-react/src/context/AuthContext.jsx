import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import {
  UNAUTHORIZED_EVENT,
  clearAuthToken,
  getAuthToken,
  getCurrentUser,
  login as loginApi,
  loginWithGoogle as loginWithGoogleApi,
  logout as logoutApi,
} from '../services/api'
import { buildProfile, isProfileComplete, normalizeUser } from '../utils/authUser'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Hanya "memuat" jika ada token yang perlu divalidasi ke server.
  const [isLoading, setIsLoading] = useState(() => Boolean(getAuthToken()))

  // Pulihkan sesi saat aplikasi dibuka.
  useEffect(() => {
    if (!getAuthToken()) return undefined

    let active = true

    getCurrentUser()
      .then(({ user: remoteUser }) => {
        if (active) setUser(normalizeUser(remoteUser))
      })
      .catch((error) => {
        // 401: token tidak valid -> bersihkan. Gangguan jaringan: token dibiarkan.
        if (error?.status === 401) clearAuthToken()
        console.error('Sesi login tidak dapat dipulihkan:', error)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Token kedaluwarsa/dicabut di tengah sesi (dipancarkan oleh interceptor axios).
  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const authData = await loginApi(email, password)
    setUser(normalizeUser(authData.user))
    return authData.user
  }, [])

  const loginWithGoogle = useCallback(async (idToken) => {
    const authData = await loginWithGoogleApi(idToken)
    setUser(normalizeUser(authData.user))
    return authData.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutApi()
    } catch (error) {
      console.error('Logout dari server gagal:', error)
    } finally {
      setUser(null)
    }
  }, [])

  const refreshUser = useCallback(async () => {
    const { user: remoteUser } = await getCurrentUser()
    const normalized = normalizeUser(remoteUser)
    setUser(normalized)
    return normalized
  }, [])

  // Gabungkan data terbaru (mis. hasil PATCH /profile) ke user aktif.
  const updateUser = useCallback((patch) => {
    setUser((current) => (current ? normalizeUser({ ...current, ...patch }) : current))
  }, [])

  const value = useMemo(() => {
    const profile = buildProfile(user)

    return {
      user,
      profile,
      isAuthenticated: Boolean(user),
      isLoading,
      isVerified: Boolean(user?.campus_verified),
      isProfileComplete: isProfileComplete(profile),
      login,
      loginWithGoogle,
      logout,
      refreshUser,
      updateUser,
    }
  }, [user, isLoading, login, loginWithGoogle, logout, refreshUser, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}