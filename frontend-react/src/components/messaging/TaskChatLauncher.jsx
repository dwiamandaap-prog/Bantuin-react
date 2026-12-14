import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMatch } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import useAutoRefresh from '../../hooks/useAutoRefresh'
import { useRealtime } from '../../hooks/useRealtime'
import { getConversationByTask } from '../../services/chatApi'
import ChatThread from './ChatThread'
import '../../styles/floating.css'

/**
 * Ikon chat di pojok kanan bawah halaman /pekerjaan/:taskId. Hanya tampil bagi
 * requester & runner setelah tugas diklaim, dan hilang saat chat ditutup.
 */
function TaskChatLauncher() {
  const match = useMatch('/pekerjaan/:taskId')
  const taskId = match?.params.taskId
  const { isAuthenticated } = useAuth()
  const { unreadByConversation } = useRealtime()

  const [conversation, setConversation] = useState(null)
  const [open, setOpen] = useState(false)

  const enabled = Boolean(taskId && isAuthenticated)

  const load = useCallback(async () => {
    if (!enabled) return

    try {
      setConversation(await getConversationByTask(taskId))
    } catch (error) {
      // 404/403: tugas belum diklaim atau bukan peserta -> tidak ada tombol chat.
      if ([403, 404].includes(error.status)) setConversation(null)
    }
  }, [enabled, taskId])

  useEffect(() => {
    setOpen(false)
    setConversation(null)
    load()
  }, [load])

  useAutoRefresh(load, { intervalMs: 15000, enabled })

  const visible = enabled && conversation && !conversation.is_closed

  useEffect(() => {
    if (conversation?.is_closed) setOpen(false)
  }, [conversation?.is_closed])

  if (!visible) return null

  const unread = unreadByConversation[conversation.id] || 0

  return createPortal(
    <>
      {open && (
        <div className="chat-float-window" role="dialog" aria-label="Chat tugas">
          <ChatThread conversationId={conversation.id} variant="floating" onClose={() => setOpen(false)} />
        </div>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? 'Tutup chat' : 'Buka chat tugas'}
        aria-expanded={open}
        title="Chat"
      >
        <i className={`bi ${open ? 'bi-x-lg' : 'bi-chat-dots-fill'}`} aria-hidden="true"></i>
        {!open && unread > 0 && (
          <span className="chat-fab-badge">{unread > 99 ? '99+' : unread}</span>
        )}
      </button>
    </>,
    document.body,
  )
}

export default TaskChatLauncher