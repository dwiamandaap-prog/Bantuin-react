import { useState } from 'react'
import useAdminList from '../../hooks/useAdminList'
import { useToast } from '../../hooks/useToast'
import { getAdminWithdrawals, processAdminWithdrawal } from '../../services/api'
import { formatDateTime, formatRupiah } from '../../utils/taskView'
import AdminListState from './AdminListState'

const FILTERS = [
  { id: 'pending', label: 'Menunggu' },
  { id: 'processed', label: 'Disetujui' },
  { id: 'rejected', label: 'Ditolak' },
  { id: '', label: 'Semua' },
]

const STATUS_LABELS = { pending: 'Menunggu', processed: 'Disetujui', rejected: 'Ditolak' }
const DESTINATION_LABELS = { bank: 'Rekening bank', ewallet: 'E-wallet' }

function AdminWithdrawals() {
  const toast = useToast()
  const [filter, setFilter] = useState('pending')
  const [notes, setNotes] = useState({})
  const [busyId, setBusyId] = useState(null)

  const list = useAdminList(getAdminWithdrawals, 'withdrawals', { status: filter })

  async function handle(item, action) {
    const verb = action === 'approve' ? 'Setujui' : 'Tolak'
    const extra =
      action === 'approve'
        ? 'Pastikan transfer ke rekening/e-wallet tujuan sudah dilakukan.'
        : 'Saldo akan dikembalikan ke wallet pengguna.'

    if (!window.confirm(`${verb} penarikan ${formatRupiah(item.amount)} dari ${item.user?.name || 'pengguna'}?\n${extra}`)) {
      return
    }

    setBusyId(item.id)

    try {
      await processAdminWithdrawal(item.id, action, (notes[item.id] || '').trim())
      toast.success(action === 'approve' ? 'Penarikan disetujui.' : 'Penarikan ditolak, saldo dikembalikan.')
      await list.reload(true)
    } catch (error) {
      toast.error(error.message || 'Penarikan gagal diproses.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading admin-reports-heading">
        <div>
          <h3>Permintaan Penarikan</h3>
          <p>
            {list.total} permintaan pada filter ini. Saldo sudah dipotong saat pengajuan dan
            dikembalikan otomatis bila ditolak.
          </p>
        </div>

        <div className="admin-filter-tabs" aria-label="Filter penarikan">
          {FILTERS.map((item) => (
            <button
              type="button"
              className={filter === item.id ? 'active' : ''}
              aria-pressed={filter === item.id}
              key={item.id || 'all'}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <AdminListState list={list} emptyText="Tidak ada permintaan penarikan pada filter ini.">
        <div className="admin-record-list">
          {list.items.map((item) => {
            const pending = item.status === 'pending'

            return (
              <article className="admin-record" key={item.id}>
                <div className="admin-record-head">
                  <div>
                    <strong>{formatRupiah(item.amount)} · {item.user?.name || 'Pengguna'}</strong>
                    <p className="admin-meta">
                      {item.user?.email} · {formatDateTime(item.created_at)}
                    </p>
                  </div>
                  <span className={`admin-status admin-status-${pending ? 'review' : item.status === 'processed' ? 'active' : 'suspended'}`}>
                    {STATUS_LABELS[item.status] || item.status}
                  </span>
                </div>

                <p>
                  <strong>{DESTINATION_LABELS[item.destination_type] || item.destination_type}:</strong>{' '}
                  {item.destination_account}
                </p>

                {item.processed_at && (
                  <p className="admin-meta">Diproses {formatDateTime(item.processed_at)}</p>
                )}

                {pending && (
                  <div className="admin-form-row">
                    <label className="admin-field grow">
                      Catatan admin (opsional)
                      <input
                        value={notes[item.id] || ''}
                        maxLength={500}
                        onChange={(event) =>
                          setNotes((current) => ({ ...current, [item.id]: event.target.value }))
                        }
                        placeholder="Alasan bila ditolak"
                      />
                    </label>
                    <button
                      type="button"
                      className="admin-table-action"
                      disabled={busyId === item.id}
                      onClick={() => handle(item, 'approve')}
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      className="admin-table-action is-danger"
                      disabled={busyId === item.id}
                      onClick={() => handle(item, 'reject')}
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminWithdrawals