import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAdminList from '../../hooks/useAdminList'
import { useToast } from '../../hooks/useToast'
import { getAdminPayments, refundPayment, releasePayment } from '../../services/api'
import { formatDateTime, formatRupiah } from '../../utils/taskView'
import AdminListState from './AdminListState'

const STATUS_OPTIONS = [
  { value: '', label: 'Semua status' },
  { value: 'pending', label: 'Menunggu bayar' },
  { value: 'held', label: 'Ditahan' },
  { value: 'released', label: 'Diteruskan' },
  { value: 'refunded', label: 'Dikembalikan' },
  { value: 'failed', label: 'Gagal' },
]

const STATUS_LABELS = Object.fromEntries(STATUS_OPTIONS.filter((o) => o.value).map((o) => [o.value, o.label]))
const STATUS_CLASS = { held: 'review', pending: 'review', released: 'active', refunded: 'active', failed: 'suspended' }

function AdminPayments() {
  const toast = useToast()
  const [status, setStatus] = useState('held')
  const [busyId, setBusyId] = useState(null)

  const list = useAdminList(getAdminPayments, 'payments', { status })

  async function handleAction(payment, action) {
    const title = payment.task?.title || `Tugas #${payment.task_id}`
    const message =
      action === 'release'
        ? `Teruskan ${formatRupiah(payment.amount)} untuk “${title}” ke saldo pelaksana?`
        : `Kembalikan ${formatRupiah(payment.amount)} untuk “${title}” ke pemilik tugas?`

    if (!window.confirm(`${message}\nAksi ini tercatat di audit log dan tidak dapat dibatalkan.`)) return

    setBusyId(payment.id)

    try {
      if (action === 'release') await releasePayment(payment.id)
      else await refundPayment(payment.id)

      toast.success(action === 'release' ? 'Dana diteruskan ke pelaksana.' : 'Dana dikembalikan ke pemilik tugas.')
      await list.reload(true)
    } catch (error) {
      toast.error(error.message || 'Aksi pembayaran gagal.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading">
        <div>
          <h3>Pembayaran</h3>
          <p>{list.total} pembayaran pada filter ini. Dana berstatus &ldquo;Ditahan&rdquo; menunggu konfirmasi tugas.</p>
        </div>

        <select
          className="admin-select"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter status pembayaran"
        >
          {STATUS_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      <AdminListState list={list} emptyText="Tidak ada pembayaran pada filter ini.">
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tugas</th>
                <th>Pemilik → Pelaksana</th>
                <th>Jumlah</th>
                <th>Status</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <strong>
                      <Link to={`/pekerjaan/${payment.task_id}`}>
                        {payment.task?.title || `Tugas #${payment.task_id}`}
                      </Link>
                    </strong>
                    <small className="admin-code">{payment.midtrans_order_id}</small>
                  </td>
                  <td>
                    {payment.requester?.name || '-'}
                    <small>→ {payment.runner?.name || '-'}</small>
                  </td>
                  <td>
                    {formatRupiah(payment.amount)}
                    <small>Payout {formatRupiah(payment.runner_payout)}</small>
                  </td>
                  <td>
                    <span className={`admin-status admin-status-${STATUS_CLASS[payment.status] || 'review'}`}>
                      {STATUS_LABELS[payment.status] || payment.status}
                    </span>
                  </td>
                  <td>
                    {formatDateTime(payment.released_at || payment.refunded_at || payment.paid_at || payment.created_at)}
                  </td>
                  <td>
                    {payment.status === 'held' ? (
                      <span className="admin-inline-actions">
                        <button
                          type="button"
                          className="admin-table-action"
                          disabled={busyId === payment.id}
                          onClick={() => handleAction(payment, 'release')}
                        >
                          Teruskan
                        </button>
                        <button
                          type="button"
                          className="admin-table-action is-danger"
                          disabled={busyId === payment.id}
                          onClick={() => handleAction(payment, 'refund')}
                        >
                          Kembalikan
                        </button>
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminPayments