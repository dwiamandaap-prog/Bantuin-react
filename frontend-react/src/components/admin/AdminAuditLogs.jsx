import { useState } from 'react'
import useAdminList from '../../hooks/useAdminList'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { getAdminAuditLogs } from '../../services/api'
import { formatDateTime } from '../../utils/taskView'
import AdminListState from './AdminListState'

const SUBJECT_OPTIONS = [
  { value: '', label: 'Semua objek' },
  { value: 'App\\Models\\Task', label: 'Tugas' },
  { value: 'App\\Models\\User', label: 'Pengguna' },
  { value: 'App\\Models\\Payment', label: 'Pembayaran' },
  { value: 'App\\Models\\Withdrawal', label: 'Penarikan' },
  { value: 'App\\Models\\Dispute', label: 'Sengketa' },
  { value: 'App\\Models\\Report', label: 'Laporan' },
]

function subjectLabel(log) {
  if (!log.subject_type) return '-'
  const name = String(log.subject_type).split('\\').pop()
  return log.subject_id ? `${name} #${log.subject_id}` : name
}

function metadataText(metadata) {
  if (!metadata || (Array.isArray(metadata) && metadata.length === 0)) return ''
  if (typeof metadata === 'object' && Object.keys(metadata).length === 0) return ''

  const text = JSON.stringify(metadata)
  return text.length > 160 ? `${text.slice(0, 160)}…` : text
}

function AdminAuditLogs() {
  const [action, setAction] = useState('')
  const [subjectType, setSubjectType] = useState('')

  const debouncedAction = useDebouncedValue(action.trim())
  const list = useAdminList(getAdminAuditLogs, 'logs', {
    action: debouncedAction,
    subject_type: subjectType,
  })

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading">
        <div>
          <h3>Audit Log</h3>
          <p>Catatan aksi sensitif: transaksi, status akun, dan keputusan admin.</p>
        </div>

        <div className="admin-toolbar">
          <select
            className="admin-select"
            value={subjectType}
            onChange={(event) => setSubjectType(event.target.value)}
            aria-label="Filter objek"
          >
            {SUBJECT_OPTIONS.map((option) => (
              <option value={option.value} key={option.value}>{option.label}</option>
            ))}
          </select>

          <label className="admin-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <span className="visually-hidden">Cari aksi</span>
            <input
              type="search"
              value={action}
              onChange={(event) => setAction(event.target.value)}
              placeholder="Cari aksi, mis. dispute"
            />
          </label>
        </div>
      </div>

      <AdminListState list={list} emptyText="Tidak ada catatan pada filter ini.">
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Objek</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.created_at)}</td>
                  <td>{log.actor?.name || 'Sistem'}</td>
                  <td><span className="admin-code">{log.action}</span></td>
                  <td>{subjectLabel(log)}</td>
                  <td><span className="admin-code">{metadataText(log.metadata)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminAuditLogs