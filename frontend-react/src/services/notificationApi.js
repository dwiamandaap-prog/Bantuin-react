import http from './http'
import { formatRupiah, humanizeCategory } from '../utils/taskView'

const STATUS_PHRASES = {
  claimed: 'diambil oleh pelaksana',
  in_progress: 'sedang dikerjakan',
  delivered: 'menunggu konfirmasimu',
  confirmed: 'selesai',
  disputed: 'disengketakan',
  cancelled: 'dibatalkan',
  expired: 'kedaluwarsa',
}

// Halaman notifikasi (Laravel paginator) -> { items, total, lastPage }
export async function getNotifications({ page = 1, unreadOnly = false } = {}) {
  const result = await http.get('/notifications', {
    params: { page, unread_only: unreadOnly ? 1 : undefined },
  })
  const paginator = result.data || {}

  return {
    items: Array.isArray(paginator.data) ? paginator.data : [],
    total: paginator.total ?? 0,
    lastPage: paginator.last_page ?? 1,
  }
}

export async function getUnreadNotificationCount() {
  const result = await http.get('/notifications', { params: { unread_only: 1 } })
  return result.data?.total ?? 0
}

export function markNotificationRead(notificationId) {
  return http.patch(`/notifications/${encodeURIComponent(notificationId)}/read`)
}

export function markAllNotificationsRead() {
  return http.patch('/notifications/read-all')
}

/**
 * Menyamakan bentuk notifikasi dari REST ({ id, data: {...}, read_at }) dan dari
 * realtime ({ ...data, id, type: 'App\\Notifications\\Kelas' }). Pada realtime,
 * field `type` ditimpa Laravel dengan nama class, jadi jenisnya dibaca dari nama class.
 */
export function normalizeNotification(raw) {
  const isRest = raw && typeof raw.data === 'object' && raw.data !== null
  const data = isRest ? raw.data : raw

  let kind = isRest ? data.type : null
  if (!kind) {
    const className = String(raw?.type || '')
    if (className.includes('NewTaskAvailable')) kind = 'task.available'
    else if (className.includes('TaskStatusChanged')) kind = 'task.status_changed'
  }

  let title = 'Notifikasi baru'
  let description = data.title || ''
  const to = data.task_id ? `/pekerjaan/${data.task_id}` : '/beranda'

  if (kind === 'task.available') {
    title = data.priority ? 'Tugas prioritas untukmu' : 'Tugas baru tersedia'
    description = [
      data.title,
      [humanizeCategory(data.category), formatRupiah(data.final_price)].join(' · '),
    ].filter(Boolean).join(' — ')
  } else if (kind === 'task.status_changed') {
    title = 'Status tugas berubah'
    description = `"${data.title}" ${STATUS_PHRASES[data.new_status] || data.new_status || 'diperbarui'}`
  }

  return {
    id: raw.id,
    kind,
    title,
    description,
    to,
    readAt: isRest ? raw.read_at : null,
    createdAt: isRest ? raw.created_at : new Date().toISOString(),
  }
}