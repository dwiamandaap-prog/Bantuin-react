import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { getConversations } from '../services/chatApi'
import { createEcho } from '../services/echo'
import { getAuthToken } from '../services/http'
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead as markAllReadApi,
  markNotificationRead as markReadApi,
  normalizeNotification,
} from '../services/notificationApi'

export const RealtimeContext = createContext(null)

function previewOf(event) {
  if (event.body) return String(event.body).slice(0, 80)
  if (event.attachment?.is_image) return 'Mengirim sebuah gambar'
  if (event.attachment) return `Mengirim file ${event.attachment.name}`
  return 'Pesan baru'
}

/**
 * Satu koneksi Echo/Reverb per sesi login. Menangani:
 *  - notifikasi (daftar, jumlah belum dibaca, toast)
 *  - pesan chat masuk (badge belum dibaca + toast + pub/sub untuk ChatThread)
 */
export function RealtimeProvider({ children }) {
  const { user, isAuthenticated } = useAuth()
  const toast = useToast()
  const userId = user?.id ?? null

  const [notifications, setNotifications] = useState([])
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [unreadByConversation, setUnreadByConversation] = useState({})
  const [connection, setConnection] = useState('offline')

  const listeners = useRef(new Set())
  const activeConversation = useRef(null)
  const notificationsRef = useRef([])

  useEffect(() => {
    notificationsRef.current = notifications
  }, [notifications])

  const refreshNotifications = useCallback(async () => {
    try {
      const [page, unread] = await Promise.all([
        getNotifications({ page: 1 }),
        getUnreadNotificationCount(),
      ])
      setNotifications(page.items.map((item) => normalizeNotification(item)))
      setUnreadNotifications(unread)
    } catch (error) {
      console.error('Gagal memuat notifikasi:', error)
    }
  }, [])

  const refreshChatUnread = useCallback(async () => {
    try {
      const list = await getConversations()
      const map = {}
      list.forEach((conversation) => {
        if (conversation.unread_count > 0) map[conversation.id] = conversation.unread_count
      })
      setUnreadByConversation(map)
    } catch (error) {
      console.error('Gagal memuat jumlah pesan belum dibaca:', error)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated || userId == null) {
      setNotifications([])
      setUnreadNotifications(0)
      setUnreadByConversation({})
      setConnection('offline')
      return undefined
    }

    refreshNotifications()
    refreshChatUnread()

    const token = getAuthToken()
    if (!token) return undefined

    let echo
    try {
      echo = createEcho(token)
    } catch (error) {
      console.error('Koneksi realtime tidak dapat dibuat:', error)
      return undefined
    }

    const channelName = `App.Models.User.${userId}`
    const channel = echo.private(channelName)

    channel.notification((payload) => {
      const incoming = normalizeNotification(payload)
      setNotifications((current) =>
        current.some((item) => item.id === incoming.id) ? current : [incoming, ...current],
      )
      setUnreadNotifications((count) => count + 1)
      toast.info(`${incoming.title}: ${incoming.description}`)
    })

    channel.listen('.message.sent', (event) => {
      listeners.current.forEach((listener) => listener(event))

      if (Number(event.sender_id) === Number(userId)) return
      if (Number(activeConversation.current) === Number(event.conversation_id)) return

      setUnreadByConversation((current) => ({
        ...current,
        [event.conversation_id]: (current[event.conversation_id] || 0) + 1,
      }))
      toast.info(`${event.sender?.name || 'Pesan baru'}: ${previewOf(event)}`)
    })

    const connectionApi = echo.connector?.pusher?.connection
    connectionApi?.bind('state_change', ({ current }) => setConnection(current))
    // Setelah tersambung ulang, kejar data yang mungkin terlewat.
    connectionApi?.bind('connected', () => {
      refreshNotifications()
      refreshChatUnread()
    })

    return () => {
      echo.leave(channelName)
      echo.disconnect()
    }
  }, [isAuthenticated, userId, toast, refreshNotifications, refreshChatUnread])

  const markNotificationRead = useCallback(
    async (notificationId) => {
      const target = notificationsRef.current.find((item) => item.id === notificationId)
      if (!target || target.readAt) return

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, readAt: new Date().toISOString() } : item,
        ),
      )
      setUnreadNotifications((count) => Math.max(0, count - 1))

      try {
        await markReadApi(notificationId)
      } catch (error) {
        console.error('Gagal menandai notifikasi:', error)
        refreshNotifications()
      }
    },
    [refreshNotifications],
  )

  const markAllNotificationsRead = useCallback(async () => {
    const now = new Date().toISOString()
    setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || now })))
    setUnreadNotifications(0)

    try {
      await markAllReadApi()
    } catch (error) {
      console.error('Gagal menandai semua notifikasi:', error)
      refreshNotifications()
    }
  }, [refreshNotifications])

  // ChatThread mendaftar untuk menerima setiap event `.message.sent`.
  const subscribeMessages = useCallback((listener) => {
    listeners.current.add(listener)
    return () => listeners.current.delete(listener)
  }, [])

  // Percakapan yang sedang terbuka: tidak dihitung belum dibaca dan tanpa toast.
  const setActiveConversation = useCallback((conversationId) => {
    activeConversation.current = conversationId

    if (conversationId != null) {
      setUnreadByConversation((current) => {
        if (!current[conversationId]) return current
        const next = { ...current }
        delete next[conversationId]
        return next
      })
    }
  }, [])

  const unreadMessages = useMemo(
    () => Object.values(unreadByConversation).reduce((sum, count) => sum + count, 0),
    [unreadByConversation],
  )

  const value = useMemo(
    () => ({
      connection,
      notifications,
      unreadNotifications,
      unreadMessages,
      unreadByConversation,
      refreshNotifications,
      refreshChatUnread,
      markNotificationRead,
      markAllNotificationsRead,
      subscribeMessages,
      setActiveConversation,
    }),
    [
      connection,
      notifications,
      unreadNotifications,
      unreadMessages,
      unreadByConversation,
      refreshNotifications,
      refreshChatUnread,
      markNotificationRead,
      markAllNotificationsRead,
      subscribeMessages,
      setActiveConversation,
    ],
  )

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}