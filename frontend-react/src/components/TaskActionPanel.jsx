import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import useShareLocation from '../hooks/useShareLocation'
import { useToast } from '../hooks/useToast'
import {
  cancelTask,
  claimTask,
  confirmTaskComplete,
  createPayment,
  deleteTask,
  deliverTask,
  startTask,
} from '../services/api'
import { syncTaskPayment, unclaimTask } from '../services/taskApi'
import { DELIVERY_RADIUS_METERS, distanceMeters, formatDistance, toPoint } from '../utils/geo'
import { getCurrentCoordinates } from '../utils/geolocation'
import { payWithSnap } from '../utils/midtrans'
import {
  formatRupiah,
  getNextStepHint,
  getTaskActions,
  getTaskRole,
  isCashTask,
} from '../utils/taskView'
import '../styles/job-detail.css'
import '../styles/task-live.css'
import '../styles/tasks.css'

function formatClock(timestamp) {
  return timestamp
    ? new Date(timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : ''
}

function TaskActionPanel({ task, onTaskChange, onEdit, onRemoved }) {
  const { user, isVerified } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const [shareLocation, setShareLocation] = useState(true)

  const role = getTaskRole(task, user?.id)
  const actions = getTaskActions(task, user?.id)
  const hint = getNextStepHint(task, user?.id)
  const cash = isCashTask(task)
  const paymentStatus = task.payment?.status

  // Runner membagikan lokasi hanya saat tugas dikerjakan & ia mengizinkan.
  const sharing = useShareLocation({
    taskId: task.id,
    enabled: role === 'runner' && task.status === 'in_progress' && shareLocation,
  })

  // Menjalankan satu aksi dengan indikator sibuk + toast hasil.
  async function run(name, request, successMessage) {
    setBusy(name)

    try {
      const result = await request()
      const message =
        typeof successMessage === 'function' ? successMessage(result) : successMessage
      toast.success(message || result?.message || 'Berhasil.')
      return result
    } catch (error) {
      toast.error(error.message || 'Aksi gagal dilakukan.')
      return null
    } finally {
      setBusy('')
    }
  }

  async function handleClaim() {
    const result = await run('claim', () => claimTask(task.id), (response) =>
      response.task?.status === 'in_progress'
        ? 'Tugas cash diambil dan langsung berstatus dikerjakan.'
        : 'Tugas berhasil diambil. Menunggu pemilik tugas membayar.',
    )

    if (result?.task) onTaskChange(result.task)
  }

  async function handleCancel() {
    if (!window.confirm('Batalkan tugas ini? Tugas tidak akan muncul lagi di daftar.')) return

    const result = await run('cancel', () => cancelTask(task.id), 'Tugas dibatalkan.')
    if (result?.task) onTaskChange(result.task)
  }

  async function handleDelete() {
    if (!window.confirm(`Hapus tugas “${task.title}”? Tindakan ini tidak dapat dibatalkan.`)) return

    const result = await run('delete', () => deleteTask(task.id), 'Tugas dihapus.')
    if (result) onRemoved?.()
  }

  // Bayar via Midtrans Snap. Status akhir ditentukan SERVER: setelah popup
  // ditutup kita minta server memeriksa langsung ke Midtrans.
  async function handlePay() {
    setBusy('pay')

    try {
      const payment = await createPayment(task.id)

      if (!payment.snap_token) {
        throw new Error('Token pembayaran tidak diterima dari server.')
      }

      const { outcome } = await payWithSnap(payment.snap_token)
      const synced = await syncTaskPayment(task.id)

      onTaskChange(synced.task)

      if (synced.task.payment?.status === 'held') {
        toast.success('Pembayaran diterima. Dana ditahan aman sampai tugas selesai.')
      } else if (outcome === 'closed') {
        toast.info('Jendela pembayaran ditutup. Kamu bisa membayar lagi selama tugas belum kedaluwarsa.')
      } else {
        toast.info('Pembayaran belum terkonfirmasi. Jika sudah membayar, tekan “Periksa status pembayaran”.')
      }
    } catch (error) {
      toast.error(error.message || 'Pembayaran gagal diproses.')
    } finally {
      setBusy('')
    }
  }

  async function handleCheckPayment() {
    const result = await run('check', () => syncTaskPayment(task.id), (response) =>
      response.task?.payment?.status === 'held'
        ? 'Pembayaran terkonfirmasi. Dana ditahan aman.'
        : 'Pembayaran belum terkonfirmasi oleh Midtrans.',
    )

    if (result?.task) onTaskChange(result.task)
  }

  async function handleStart() {
    const result = await run('start', () => startTask(task.id), 'Tugas ditandai sedang dikerjakan.')
    if (result?.task) onTaskChange(result.task)
  }

  async function handleDeliver() {
    setBusy('deliver')

    try {
      // Posisi saat ini dikirim; server mencatat apakah posisi berada di radius tujuan.
      const coordinates = await getCurrentCoordinates()

      // Titik tujuan: pengantaran bila ada, jika tidak titik Pengambilan (sama seperti BE).
      const target =
        toPoint(task.dropoff_lat, task.dropoff_lng) || toPoint(task.pickup_lat, task.pickup_lng)

      // Di luar radius TIDAK memblokir (sesuai BE); runner hanya diperingatkan
      // karena jarak ini dicatat dan bisa dilihat admin saat sengketa.
      if (target) {
        const distance = distanceMeters([coordinates.lat, coordinates.lng], target)

        if (distance > DELIVERY_RADIUS_METERS) {
          const proceed = window.confirm(
            `Posisimu sekitar ${formatDistance(distance)} dari titik tujuan (batas ${DELIVERY_RADIUS_METERS} m).\n\n` +
              'Tugas tetap bisa ditandai selesai, tetapi jarak ini dicatat dan dapat dilihat admin bila terjadi sengketa. Lanjutkan?',
          )

          if (!proceed) return
        }
      }

      const result = await deliverTask(task.id, coordinates)

      onTaskChange(result.task)
      toast.success('Tugas ditandai selesai diantar. Menunggu konfirmasi pemilik tugas.')
    } catch (error) {
      toast.error(error.message || 'Gagal menandai tugas selesai.')
    } finally {
      setBusy('')
    }
  }

  async function handleConfirm() {
    const message = cash
      ? 'Konfirmasi tugas selesai? Pastikan upah tunai sudah kamu berikan kepada pelaksana.'
      : 'Konfirmasi tugas selesai? Dana akan langsung diteruskan ke pelaksana dan tidak dapat ditarik kembali.'

    if (!window.confirm(message)) return

    const result = await run('confirm', () => confirmTaskComplete(task.id), (response) =>
      response.task?.payment_method === 'cash'
        ? 'Tugas selesai. Terima kasih sudah memakai Bantuin!'
        : 'Tugas selesai. Dana sudah diteruskan ke pelaksana.',
    )

    if (result?.task) onTaskChange(result.task)
  }

  async function handleUnclaim() {
    if (!window.confirm('Lepas klaim tugas ini? Tugas akan kembali tersedia untuk pelaksana lain.')) return

    const result = await run('unclaim', () => unclaimTask(task.id), 'Klaim dilepas. Tugas kembali tersedia.')
    if (result?.task) onTaskChange(result.task)
  }

  if (actions.length === 0 && !hint) return null

  const disabled = busy !== ''
  const showRunnerSharing = role === 'runner' && task.status === 'in_progress'

  return (
    <section className="task-action-panel" aria-label="Tindakan tugas">
      {hint && <p className="task-detail-hint">{hint}</p>}

      {paymentStatus === 'held' && ['requester', 'runner'].includes(role) && task.status !== 'confirmed' && (
        <p className="task-detail-hint is-success">
          <i className="bi bi-shield-check" aria-hidden="true"></i>{' '}
          Dana {formatRupiah(task.final_price)} ditahan aman oleh sistem.
        </p>
      )}

      {showRunnerSharing && (
        <div className="live-share-box">
          <label className="live-share-toggle">
            <input
              type="checkbox"
              checked={shareLocation}
              onChange={(event) => setShareLocation(event.target.checked)}
            />
            <span>
              <strong>Bagikan lokasiku ke pemilik tugas</strong>
              <small>
                Hanya selama pekerjaan berjalan, dan berhenti otomatis saat tugas ditandai
                selesai. Posisi tidak disimpan permanen. Biarkan halaman ini tetap terbuka.
              </small>
            </span>
          </label>

          {shareLocation && (
            <p className={`live-share-status is-${sharing.status}`} role="status">
              {sharing.status === 'starting' && 'Menunggu sinyal GPS...'}
              {sharing.status === 'active' && `Lokasi dibagikan · terakhir terkirim ${formatClock(sharing.lastSentAt)}`}
              {['denied', 'error', 'unsupported'].includes(sharing.status) && sharing.message}
            </p>
          )}
        </div>
      )}

      {actions.length > 0 && (
        <div className="job-detail-actions">
          {actions.includes('claim') && (
            <button
              type="button"
              className="job-detail-primary"
              onClick={handleClaim}
              disabled={disabled || !isVerified}
            >
              {busy === 'claim' ? 'Mengambil...' : cash ? 'Ambil & Kerjakan (Cash)' : 'Ambil Tugas'}
            </button>
          )}

          {actions.includes('pay') && (
            <button type="button" className="job-detail-primary" onClick={handlePay} disabled={disabled}>
              {busy === 'pay'
                ? 'Memproses...'
                : `${paymentStatus === 'pending' ? 'Bayar ulang' : 'Bayar'} ${formatRupiah(task.final_price)}`}
            </button>
          )}

          {actions.includes('pay') && paymentStatus === 'pending' && (
            <button type="button" className="job-detail-secondary" onClick={handleCheckPayment} disabled={disabled}>
              {busy === 'check' ? 'Memeriksa...' : 'Periksa status pembayaran'}
            </button>
          )}

          {actions.includes('start') && (
            <button type="button" className="job-detail-primary" onClick={handleStart} disabled={disabled}>
              {busy === 'start' ? 'Memulai...' : 'Mulai Dikerjakan'}
            </button>
          )}

          {actions.includes('deliver') && (
            <button type="button" className="job-detail-primary" onClick={handleDeliver} disabled={disabled}>
              {busy === 'deliver' ? 'Memeriksa lokasi...' : 'Tandai Selesai Diantar'}
            </button>
          )}

          {actions.includes('confirm') && (
            <button type="button" className="job-detail-primary" onClick={handleConfirm} disabled={disabled}>
              {busy === 'confirm' ? 'Memproses...' : 'Konfirmasi Selesai'}
            </button>
          )}

          {actions.includes('edit') && (
            <button type="button" className="job-detail-primary" onClick={() => onEdit?.(task)} disabled={disabled}>
              Edit Tugas
            </button>
          )}

          {actions.includes('unclaim') && (
            <button type="button" className="job-detail-secondary" onClick={handleUnclaim} disabled={disabled}>
              {busy === 'unclaim' ? 'Melepas...' : 'Lepas Klaim'}
            </button>
          )}

          {actions.includes('cancel') && (
            <button type="button" className="job-detail-secondary" onClick={handleCancel} disabled={disabled}>
              {busy === 'cancel' ? 'Membatalkan...' : 'Batalkan'}
            </button>
          )}

          {actions.includes('delete') && (
            <button
              type="button"
              className="job-detail-secondary task-danger-button"
              onClick={handleDelete}
              disabled={disabled}
            >
              {busy === 'delete' ? 'Menghapus...' : 'Hapus'}
            </button>
          )}
        </div>
      )}

      {actions.includes('claim') && !isVerified && (
        <p className="task-detail-hint is-warning">
          Verifikasi email kampusmu dulu untuk mengambil tugas.{' '}
          <Link to="/profil/keamanan">Buka Keamanan Akun</Link>
        </p>
      )}
    </section>
  )
}

export default TaskActionPanel