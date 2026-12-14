import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import ChatThread from '../components/messaging/ChatThread'
import ConversationList from '../components/messaging/ConversationList'
import { useAuth } from '../hooks/useAuth'
import { useRealtime } from '../hooks/useRealtime'
import { getConversations } from '../services/chatApi'
import '../styles/messages.css'

function Messages() {
  const { conversationId } = useParams()
  const { user } = useAuth()
  const { unreadByConversation } = useRealtime()

  const [conversations, setConversations] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error

  const load = useCallback(async () => {
    try {
      setConversations(await getConversations())
      setStatus('ready')
    } catch (error) {
      console.error('Gagal memuat percakapan:', error)
      setStatus((current) => (current === 'ready' ? current : 'error'))
    }
  }, [])

  // Muat ulang daftar saat pindah percakapan atau ada pesan baru masuk.
  useEffect(() => {
    load()
  }, [load, conversationId, unreadByConversation])

  return (
    <div className={`messages-page${conversationId ? ' has-selected-conversation' : ''}`}>
      <header className="messages-page-header">
        <div>
          <h2>Pesan</h2>
          <p>Koordinasikan tugas dengan pemilik atau pelaksananya. Kirim foto dan file langsung dari chat.</p>
        </div>
      </header>

      {status === 'error' ? (
        <div className="conversation-empty">
          <i className="bi bi-exclamation-circle"></i>
          <strong>Percakapan gagal dimuat</strong>
          <button type="button" onClick={load}>Coba lagi</button>
        </div>
      ) : (
        <div className="messages-workspace">
          <ConversationList
            conversations={conversations}
            activeId={conversationId}
            currentUserId={user?.id}
          />

          {conversationId ? (
            <ChatThread key={conversationId} conversationId={conversationId} variant="page" />
          ) : (
            <section className="ct-thread is-page">
              <div className="ct-state">
                <i className="bi bi-chat-dots" aria-hidden="true"></i>
                <p>{conversations.length ? 'Pilih percakapan dari daftar.' : 'Belum ada percakapan.'}</p>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

export default Messages