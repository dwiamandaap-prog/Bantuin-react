import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCampusLabel } from '../utils/campus'
import {
  formatDateTime,
  formatRelativeTime,
  formatRupiah,
  getStatusLabel,
  getStatusTone,
  getTaskActions,
  getTaskRole,
  getUrgencyLabel,
  humanizeCategory,
  isCashTask,
} from '../utils/taskView'
import '../styles/campus.css'
import '../styles/post-card.css'
import '../styles/tasks.css'

const STATUS_CLASS = {
  open: 'job-status-open',
  waiting: 'job-status-payment_pending',
  active: 'job-status-in_progress',
  review: 'job-status-awaiting_confirmation',
  done: 'job-status-completed',
  danger: 'job-status-cancelled',
}

// Teks "perlu tindakan" untuk pemilik/pelaksana (dipakai di Pekerjaan Saya)
const ATTENTION_TEXT = {
  pay: 'Perlu dibayar',
  start: 'Siap dimulai',
  deliver: 'Tandai selesai diantar',
  confirm: 'Menunggu konfirmasimu',
}

function TaskCard({ task, currentUserId, isPublicPreview = false, showRole = false }) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const requester = task.requester || {}
  const name = requester.name || 'Pengguna Bantuin'
  const initial = name.trim().charAt(0).toUpperCase() || 'U'
  const role = isPublicPreview ? 'guest' : getTaskRole(task, currentUserId)
  const trustScore = Number(requester.trust_score)
  const urgencyClass = task.urgency === 'high' ? 'urgent' : 'normal'
  const campusLabel = getCampusLabel(task.campus)
  const attention = showRole
    ? getTaskActions(task, currentUserId).find((action) => ATTENTION_TEXT[action])
    : null

  function openDetail() {
    try {
      window.sessionStorage.setItem(
        'bantuin-list-return',
        JSON.stringify({ path: window.location.pathname, scrollY: window.scrollY }),
      )
    } catch (error) {
      console.error('Tidak dapat menyimpan posisi daftar.', error)
    }

    navigate(`/pekerjaan/${task.id}`)
  }

  function handleCardClick(event) {
    if (
      event.target.closest(
        'a, button, input, select, textarea, [role="button"], [data-card-interactive="true"]',
      )
    ) {
      return
    }

    openDetail()
  }

  function handleCardKeyDown(event) {
    if (event.target !== event.currentTarget) return

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openDetail()
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard?.writeText(`${window.location.origin}/pekerjaan/${task.id}`)
    } catch (error) {
      console.error(error)
    }

    setMenuOpen(false)
  }

  return (
    <article
      className="post-card post-card-clickable"
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      role="link"
      tabIndex={0}
      aria-label={`Lihat detail tugas: ${task.title}`}
    >
      <div className="post-header">
        <span className="post-avatar" aria-hidden="true">
          {requester.avatar_url ? (
            <img className="post-avatar-image" src={requester.avatar_url} alt="" />
          ) : (
            initial
          )}
        </span>

        <div className="post-user">
          <div className="post-name">
            <span className="post-creator-name">{name}</span>
            <span className="post-time">· {formatRelativeTime(task.created_at)}</span>
          </div>

          <span>{[requester.prodi, requester.fakultas].filter(Boolean).join(' · ')}</span>

          {Number.isFinite(trustScore) && (
            <div className="account-rating">
              <i className="bi bi-shield-check rating-star" aria-hidden="true"></i>
              <strong>{Math.round(trustScore)}</strong>
              <span>skor kepercayaan</span>
              {requester.completed_tasks_count > 0 && (
                <>
                  <span className="rating-divider">·</span>
                  <span>{requester.completed_tasks_count} tugas selesai</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="post-menu-wrap" onClick={(event) => event.stopPropagation()}>
          <button
            className="post-more"
            aria-label="Menu tugas"
            aria-expanded={menuOpen}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <i className="bi bi-three-dots"></i>
          </button>

          {menuOpen && (
            <div className="post-menu-popover">
              <button type="button" onClick={copyLink}>
                <i className="bi bi-link-45deg" aria-hidden="true"></i> Salin tautan
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="post-content">
        <div className="post-badges">
          {campusLabel && (
            <span className="task-campus-badge">
              <i className="bi bi-building" aria-hidden="true"></i>
              {campusLabel}
            </span>
          )}
          <span className="post-category">
            <i className="bi bi-tag" aria-hidden="true"></i>
            {humanizeCategory(task.category)}
          </span>
          <span className={`post-urgency post-urgency-${urgencyClass}`}>
            {getUrgencyLabel(task.urgency)}
          </span>
          <span className={`task-pay-badge${isCashTask(task) ? ' is-cash' : ''}`}>
            <i className={`bi ${isCashTask(task) ? 'bi-cash-coin' : 'bi-shield-check'}`} aria-hidden="true"></i>
            {isCashTask(task) ? 'Cash' : 'Online'}
          </span>
          {role === 'requester' && showRole && <span className="task-card-role">Tugas buatanmu</span>}
          {role === 'runner' && showRole && <span className="task-card-role">Kamu pelaksananya</span>}
        </div>

        <h3>{task.title}</h3>
        <p className="post-description">{task.description}</p>

        <div className="post-information">
          <div className="information-item">
            <i className="bi bi-geo-alt"></i>
            <span>{task.pickup_label || 'Lokasi belum diisi'}</span>
          </div>
          <div className="information-item">
            <i className="bi bi-calendar3"></i>
            <span>{task.deadline_at ? `Tenggat ${formatDateTime(task.deadline_at)}` : 'Waktu fleksibel'}</span>
          </div>
        </div>

        <div className="post-bottom">
          <div className="post-reward">
            <span>Upah ditawarkan</span>
            <strong>{formatRupiah(task.final_price)}</strong>
          </div>
        </div>

        <div className="post-social">
          <span>
            <i className="bi bi-person-check"></i>
            {task.runner_id ? 'Sudah ada pelaksana' : 'Menunggu pelaksana'}
          </span>
          <div className={`job-status ${STATUS_CLASS[getStatusTone(task)]}`}>
            <i className="bi bi-circle-fill"></i>
            {getStatusLabel(task)}
          </div>
        </div>

        {attention && (
          <p className="task-card-attention">
            <i className="bi bi-bell-fill" aria-hidden="true"></i>
            {ATTENTION_TEXT[attention]}
          </p>
        )}
      </div>
    </article>
  )
}

export default TaskCard