import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAdminList from '../../hooks/useAdminList'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { getAdminTasks } from '../../services/api'
import {
  PAYMENT_METHOD_LABELS,
  formatDateTime,
  formatRupiah,
  getStatusLabel,
  humanizeCategory,
} from '../../utils/taskView'
import AdminListState from './AdminListState'

const STATUS_OPTIONS = [
  { value: '', label: 'Semua status' },
  { value: 'pending', label: 'Tersedia' },
  { value: 'claimed', label: 'Diambil' },
  { value: 'in_progress', label: 'Sedang dikerjakan' },
  { value: 'delivered', label: 'Menunggu konfirmasi' },
  { value: 'confirmed', label: 'Selesai' },
  { value: 'disputed', label: 'Sengketa' },
  { value: 'expired', label: 'Kedaluwarsa' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

const STATUS_CLASS = {
  confirmed: 'active',
  pending: 'review',
  claimed: 'review',
  in_progress: 'review',
  delivered: 'review',
  disputed: 'suspended',
  cancelled: 'suspended',
  expired: 'suspended',
}

const PAYMENT_STATUS_LABELS = {
  pending: 'Menunggu bayar',
  held: 'Ditahan',
  released: 'Diteruskan',
  refunded: 'Dikembalikan',
  failed: 'Gagal',
}

function AdminJobs() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')

  const debouncedQuery = useDebouncedValue(query.trim())
  const list = useAdminList(getAdminTasks, 'tasks', { q: debouncedQuery, status })

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading">
        <div>
          <h3>Pemantauan Tugas</h3>
          <p>{list.total} tugas pada filter ini. Buka detail untuk melihat progres lengkap.</p>
        </div>

        <div className="admin-toolbar">
          <select
            className="admin-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter status tugas"
          >
            {STATUS_OPTIONS.map((option) => (
              <option value={option.value} key={option.value}>{option.label}</option>
            ))}
          </select>

          <label className="admin-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <span className="visually-hidden">Cari tugas</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul tugas"
            />
          </label>
        </div>
      </div>

      <AdminListState list={list} emptyText="Tugas tidak ditemukan.">
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tugas</th>
                <th>Pemilik → Pelaksana</th>
                <th>Upah</th>
                <th>Pembayaran</th>
                <th>Status</th>
                <th>Dibuat</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((task) => (
                <tr key={task.id}>
                  <td>
                    <strong><Link to={`/pekerjaan/${task.id}`}>{task.title}</Link></strong>
                    <small>{humanizeCategory(task.category)}</small>
                  </td>
                  <td>
                    {task.requester?.name || '-'}
                    <small>→ {task.runner?.name || 'Belum ada pelaksana'}</small>
                  </td>
                  <td>{formatRupiah(task.final_price)}</td>
                  <td>
                    {PAYMENT_METHOD_LABELS[task.payment_method] || task.payment_method}
                    {task.payment && (
                      <small>{PAYMENT_STATUS_LABELS[task.payment.status] || task.payment.status}</small>
                    )}
                  </td>
                  <td>
                    <span className={`admin-status admin-status-${STATUS_CLASS[task.status] || 'review'}`}>
                      {getStatusLabel(task)}
                    </span>
                  </td>
                  <td>{formatDateTime(task.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminJobs