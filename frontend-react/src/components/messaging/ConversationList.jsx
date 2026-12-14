import { Link } from 'react-router-dom'

function lastMessagePreview(message) {
  if (!message) return 'Percakapan baru'
  if (message.body) return message.body
  if (message.attachment?.is_image) return 'Mengirim gambar'
  if (message.attachment) return `File: ${message.attachment.name}`
  return 'Pesan'
}

function ConversationList({ conversations, activeId, currentUserId }) {
  return (
    <aside className="conversation-sidebar">
      <div className="conversation-sidebar-heading">
        <h3>Percakapan</h3>
        <span>{conversations.length}</span>
      </div>

      {conversations.length ? (
        <nav className="conversation-list" aria-label="Daftar percakapan">
          {conversations.map((conversation) => {
            const partner =
              Number(conversation.requester_id) === Number(currentUserId)
                ? conversation.runner
                : conversation.requester
            const name = partner?.name || 'Pengguna Bantuin'
            const unread = conversation.unread_count || 0

            return (
              <Link
                className={`conversation-item${String(conversation.id) === String(activeId) ? ' active' : ''}`}
                key={conversation.id}
                to={`/pesan/${conversation.id}`}
              >
                <span className="conversation-avatar">
                  {partner?.avatar_url ? (
                    <img
                      src={partner.avatar_url}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                    />
                  ) : (
                    name.charAt(0).toUpperCase()
                  )}
                </span>
                <span className="conversation-copy">
                  <strong>{name}</strong>
                  <small>{conversation.task?.title}</small>
                  <span>{lastMessagePreview(conversation.latest_message)}</span>
                  {conversation.is_closed && <small>Chat ditutup</small>}
                  {unread > 0 && <span className="conversation-unread-badge">{unread} belum dibaca</span>}
                </span>
              </Link>
            )
          })}
        </nav>
      ) : (
        <div className="conversation-empty">
          <i className="bi bi-chat-square-text"></i>
          <strong>Belum ada percakapan</strong>
          <p>Chat tersedia setelah sebuah tugas diambil oleh pelaksana.</p>
        </div>
      )}
    </aside>
  )
}

export default ConversationList