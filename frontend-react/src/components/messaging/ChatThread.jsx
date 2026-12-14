import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import useAutoRefresh from '../../hooks/useAutoRefresh'
import { useRealtime } from '../../hooks/useRealtime'
import { useToast } from '../../hooks/useToast'
import { getConversation, sendMessage } from '../../services/chatApi'
import MessageAttachment, { fileIconClass, formatFileSize } from './MessageAttachment'
import '../../styles/chat-thread.css'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt']
const ACCEPT = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')

function formatTime(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Isi percakapan (header + pesan + composer). Dipakai di halaman /pesan
 * (variant="page") dan jendela mengambang di halaman tugas (variant="floating").
 */
function ChatThread({ conversationId, variant = 'page', onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const { subscribeMessages, setActiveConversation, refreshChatUnread } = useRealtime()

  const [state, setState] = useState('loading') // loading | ready | error
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [sending, setSending] = useState(false)

  const listRef = useRef(null)
  const fileInput = useRef(null)
  const cameraInput = useRef(null)

  const myId = Number(user?.id)

  const load = useCallback(
    async (silent = false) => {
      try {
        const data = await getConversation(conversationId)
        setConversation(data.conversation)
        setMessages(data.messages)
        setState('ready')
        return true
      } catch (error) {
        if (!silent) {
          setState('error')
          console.error('Gagal memuat percakapan:', error)
        }
        return false
      }
    },
    [conversationId],
  )

  // Muat awal. Server menandai pesan lawan bicara sebagai terbaca saat dibuka.
  useEffect(() => {
    setState('loading')
    setMessages([])
    setConversation(null)
    setText('')
    setFile(null)
    load().then((ok) => {
      if (ok) refreshChatUnread()
    })
  }, [load, refreshChatUnread])

  // Percakapan ini sedang dibuka: jangan hitung sebagai belum dibaca.
  useEffect(() => {
    setActiveConversation(Number(conversationId))
    return () => setActiveConversation(null)
  }, [conversationId, setActiveConversation])

  // Pesan masuk realtime.
  useEffect(
    () =>
      subscribeMessages((event) => {
        if (Number(event.conversation_id) !== Number(conversationId)) return

        setMessages((current) =>
          current.some((message) => message.id === event.id) ? current : [...current, event],
        )

        if (Number(event.sender_id) !== myId) {
          load(true).then(() => refreshChatUnread())
        }
      }),
    [subscribeMessages, conversationId, myId, load, refreshChatUnread],
  )

  // Pantau status tugas (chat bisa ditutup saat tugas selesai).
  useAutoRefresh(() => load(true), {
    intervalMs: 15000,
    enabled: state === 'ready' && !conversation?.is_closed,
  })

  // Scroll ke pesan terbaru.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages.length, state])

  // Pratinjau gambar yang akan dikirim.
  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview(null)
      return undefined
    }

    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function handlePick(event) {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return

    const extension = picked.name.split('.').pop()?.toLowerCase()

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error('Jenis file tidak didukung. Gunakan gambar, PDF, Word, Excel, PowerPoint, atau TXT.')
      return
    }

    if (picked.size > MAX_FILE_BYTES) {
      toast.error('Ukuran lampiran maksimal 10 MB.')
      return
    }

    setFile(picked)
  }

  async function handleSend(event) {
    event.preventDefault()

    const body = text.trim()
    if ((!body && !file) || sending || conversation?.is_closed) return

    setSending(true)
    try {
      const sent = await sendMessage(conversationId, { body, file })
      setMessages((current) =>
        current.some((message) => message.id === sent.id) ? current : [...current, sent],
      )
      setText('')
      setFile(null)
    } catch (error) {
      toast.error(error.errors?.attachment?.[0] || error.errors?.body?.[0] || error.message)
      if (error.status === 409) load(true)
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  if (state === 'loading') {
    return (
      <section className={`ct-thread is-${variant}`} aria-busy="true">
        <div className="ct-state"><i className="bi bi-hourglass-split" aria-hidden="true"></i><p>Memuat percakapan...</p></div>
      </section>
    )
  }

  if (state === 'error' || !conversation) {
    return (
      <section className={`ct-thread is-${variant}`}>
        <div className="ct-state">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <p>Percakapan tidak dapat dimuat.</p>
          <button type="button" className="ct-retry" onClick={() => { setState('loading'); load() }}>Coba lagi</button>
          {onClose && <button type="button" className="ct-retry" onClick={onClose}>Tutup</button>}
        </div>
      </section>
    )
  }

  const partner = Number(conversation.requester_id) === myId ? conversation.runner : conversation.requester
  const partnerName = partner?.name || 'Pengguna Bantuin'
  const isClosed = Boolean(conversation.is_closed)

  return (
    <section className={`ct-thread is-${variant}`} aria-label="Percakapan">
      <header className="ct-header">
        <Link className="ct-icon-btn ct-back" to="/pesan" aria-label="Kembali ke daftar pesan">
          <i className="bi bi-arrow-left" aria-hidden="true"></i>
        </Link>

        <span className="ct-avatar" aria-hidden="true">
          {partner?.avatar_url ? <img src={partner.avatar_url} alt="" /> : partnerName.charAt(0).toUpperCase()}
        </span>

        <div className="ct-header-copy">
          <strong>{partnerName}</strong>
          {variant === 'page' ? (
            <Link to={`/pekerjaan/${conversation.task_id}`}>{conversation.task?.title}</Link>
          ) : (
            <small>{conversation.task?.title}</small>
          )}
        </div>

        {onClose && (
          <button type="button" className="ct-icon-btn" onClick={onClose} aria-label="Tutup chat" title="Tutup">
            <i className="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        )}
      </header>

      <div className="ct-messages" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <div className="ct-state">
            <i className="bi bi-chat-dots" aria-hidden="true"></i>
            <p>Belum ada pesan. Kirim pesan, atau lampirkan file/foto untuk memulai.</p>
          </div>
        )}

        {messages.map((message) => {
          const mine = Number(message.sender_id) === myId

          return (
            <div className={`ct-row${mine ? ' mine' : ''}`} key={message.id}>
              <div className="ct-bubble">
                <MessageAttachment attachment={message.attachment} />
                {message.body && <p>{message.body}</p>}
                <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
              </div>
            </div>
          )
        })}
      </div>

      {isClosed ? (
        <div className="ct-closed" role="status">
          <i className="bi bi-lock" aria-hidden="true"></i> Chat ditutup karena tugas sudah berakhir.
        </div>
      ) : (
        <form className="ct-compose" onSubmit={handleSend}>
          {file && (
            <div className="ct-pending">
              {preview ? (
                <img src={preview} alt="" />
              ) : (
                <i className={`bi ${fileIconClass(file.name)} ct-file-icon`} aria-hidden="true"></i>
              )}
              <div className="ct-file-meta">
                <strong title={file.name}>{file.name}</strong>
                <small>{formatFileSize(file.size)}</small>
              </div>
              <button type="button" className="ct-icon-btn" onClick={() => setFile(null)} aria-label="Batalkan lampiran">
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
          )}

          <div className="ct-compose-row">
            <button type="button" className="ct-icon-btn" onClick={() => fileInput.current?.click()} aria-label="Lampirkan file" title="Lampirkan file">
              <i className="bi bi-paperclip" aria-hidden="true"></i>
            </button>
            <button type="button" className="ct-icon-btn" onClick={() => cameraInput.current?.click()} aria-label="Ambil foto" title="Ambil foto">
              <i className="bi bi-camera" aria-hidden="true"></i>
            </button>

            <input ref={fileInput} type="file" hidden accept={ACCEPT} onChange={handlePick} />
            <input ref={cameraInput} type="file" hidden accept="image/*" capture="environment" onChange={handlePick} />

            <textarea
              rows={1}
              value={text}
              maxLength={2000}
              placeholder="Tulis pesan..."
              aria-label="Tulis pesan"
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
            />

            <button
              type="submit"
              className="ct-send"
              disabled={sending || (!text.trim() && !file)}
              aria-label="Kirim pesan"
            >
              <i className={`bi ${sending ? 'bi-hourglass-split' : 'bi-send-fill'}`} aria-hidden="true"></i>
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default ChatThread