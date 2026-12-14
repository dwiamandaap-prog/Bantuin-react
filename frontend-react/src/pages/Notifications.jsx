import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useRealtime } from '../hooks/useRealtime'
import { formatRelativeTime } from '../utils/taskView'
import '../styles/feed.css'

const KIND_ICONS = {
  'task.available': 'bi-megaphone',
  'task.status_changed': 'bi-arrow-repeat',
}

function Notifications() {
  const {
    notifications,
    unreadNotifications,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useRealtime()

  useEffect(() => {
    refreshNotifications()
  }, [refreshNotifications])

  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>Notifikasi</h2>
          <p>Pembaruan aktivitas tugasmu, diterima langsung secara real-time.</p>
        </div>
      </header>

      {notifications.length > 0 && (
        <div className="notification-toolbar">
          <span>
            {unreadNotifications > 0 ? `${unreadNotifications} belum dibaca` : 'Semua sudah dibaca'}
          </span>
          {unreadNotifications > 0 && (
            <button type="button" onClick={markAllNotificationsRead}>Tandai semua dibaca</button>
          )}
        </div>
      )}

      {notifications.length ? (
        <ul className="notification-list">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <Link
                to={notification.to}
                onClick={() => markNotificationRead(notification.id)}
                className={`notification-item${notification.readAt ? ' is-read' : ''}`}
              >
                <span className="notification-icon" aria-hidden="true">
                  <i className={`bi ${KIND_ICONS[notification.kind] || 'bi-bell'}`}></i>
                </span>
                <span className="notification-copy">
                  <strong>{notification.title}</strong>
                  <span>{notification.description}</span>
                  <small>{formatRelativeTime(notification.createdAt)}</small>
                </span>
                <i className="bi bi-chevron-right" aria-hidden="true"></i>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-feed">
          <i className="bi bi-bell"></i>
          <h4>Belum ada notifikasi</h4>
          <p>Notifikasi tugas baru dan perubahan status akan muncul di sini.</p>
        </div>
      )}
    </div>
  )
}

export default Notifications