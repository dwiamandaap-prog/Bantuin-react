import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAdminList from '../../hooks/useAdminList'
import { useToast } from '../../hooks/useToast'
import { getAdminReports, resolveAdminReport, updateAdminUserStatus } from '../../services/api'
import { formatDateTime } from '../../utils/taskView'
import AdminListState from './AdminListState'

const FILTERS = [
  { id: '', label: 'Semua' },
  { id: 'pending', label: 'Menunggu' },
  { id: 'reviewed', label: 'Ditinjau' },
  { id: 'resolved', label: 'Selesai' },
  { id: 'dismissed', label: 'Ditolak' },
]

const STATUS_LABELS = {
  pending: 'Menunggu',
  reviewed: 'Ditinjau',
  resolved: 'Selesai',
  dismissed: 'Ditolak',
}

function AdminReports() {
  const toast = useToast()
  const [filter, setFilter] = useState('pending')
  const [notes, setNotes] = useState({})
  const [busyId, setBusyId] = useState(null)

  const list = useAdminList(getAdminReports, 'reports', { status: filter })

  async function handle(report, status) {
    setBusyId(report.id)

    try {
      const adminNotes = (notes[report.id] || '').trim()
      await resolveAdminReport(report.id, status, adminNotes)
      toast.success('Laporan diperbarui.')
      await list.reload(true)
    } catch (error) {
      toast.error(error.message || 'Laporan gagal diperbarui.')
    } finally {
      setBusyId(null)
    }
  }

  async function suspendReported(report) {
    const target = report.reported_user
    if (!target) return

    if (!window.confirm(`Bekukan akun ${target.name}? Semua sesi aktifnya akan berakhir.`)) return

    setBusyId(report.id)

    try {
      await updateAdminUserStatus(target.id, true)
      list.replaceItem(report.id, { reported_user: { ...target, is_suspended: true } })
      toast.success('Akun dibekukan.')
    } catch (error) {
      toast.error(error.message || 'Akun gagal dibekukan.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading admin-reports-heading">
        <div>
          <h3>Laporan Komunitas</h3>
          <p>{list.total} laporan pada filter ini.</p>
        </div>

        <div className="admin-filter-tabs" aria-label="Filter laporan">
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

      <AdminListState list={list} emptyText="Tidak ada laporan pada filter ini.">
        <div className="admin-record-list">
          {list.items.map((report) => {
            const reported = report.reported_user
            const pending = report.status === 'pending'

            return (
              <article className="admin-record" key={report.id}>
                <div className="admin-record-head">
                  <div>
                    <strong>
                      {report.reporter?.name || 'Pengguna'} melaporkan {reported?.name || 'pengguna'}
                    </strong>
                    <p className="admin-meta">
                      {formatDateTime(report.created_at)}
                      {report.task && (
                        <>
                          {' · Tugas: '}
                          <Link to={`/pekerjaan/${report.task.id}`}>{report.task.title}</Link>
                        </>
                      )}
                    </p>
                  </div>
                  <span className={`admin-status admin-status-${pending ? 'review' : 'active'}`}>
                    {STATUS_LABELS[report.status] || report.status}
                  </span>
                </div>

                <p><strong>Alasan:</strong> {report.reason}</p>
                {report.description && <p>{report.description}</p>}
                {report.admin_notes && !pending && (
                  <p className="admin-hint">Catatan admin: {report.admin_notes}</p>
                )}

                {(pending || report.status === 'reviewed') && (
                  <>
                    <div className="admin-form-row">
                      <label className="admin-field grow">
                        Catatan admin (opsional)
                        <input
                          value={notes[report.id] || ''}
                          maxLength={1000}
                          onChange={(event) =>
                            setNotes((current) => ({ ...current, [report.id]: event.target.value }))
                          }
                          placeholder="Tindakan atau alasan keputusan"
                        />
                      </label>
                    </div>

                    <div className="admin-inline-actions">
                      {pending && (
                        <button
                          type="button"
                          className="admin-table-action"
                          disabled={busyId === report.id}
                          onClick={() => handle(report, 'reviewed')}
                        >
                          Tandai ditinjau
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-table-action"
                        disabled={busyId === report.id}
                        onClick={() => handle(report, 'resolved')}
                      >
                        Selesai
                      </button>
                      <button
                        type="button"
                        className="admin-table-action"
                        disabled={busyId === report.id}
                        onClick={() => handle(report, 'dismissed')}
                      >
                        Tolak laporan
                      </button>
                      {reported && !reported.is_suspended && (
                        <button
                          type="button"
                          className="admin-table-action is-danger"
                          disabled={busyId === report.id}
                          onClick={() => suspendReported(report)}
                        >
                          Bekukan pengguna
                        </button>
                      )}
                    </div>
                  </>
                )}
              </article>
            )
          })}
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminReports