import { Fragment, useState } from 'react'
import useAdminList from '../../hooks/useAdminList'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { useToast } from '../../hooks/useToast'
import { getAdminUser, getAdminUsers, updateAdminUserStatus } from '../../services/api'
import { formatDateTime, formatRupiah } from '../../utils/taskView'
import AdminListState from './AdminListState'

function AdminUsers() {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('') // '' | '0' (aktif) | '1' (dibekukan)
  const [busyId, setBusyId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [details, setDetails] = useState({})

  const debouncedQuery = useDebouncedValue(query.trim())
  const list = useAdminList(getAdminUsers, 'users', { q: debouncedQuery, suspended: filter })

  async function toggleSuspend(user) {
    const suspend = !user.is_suspended
    const message = suspend
      ? `Bekukan akun ${user.name}? Semua sesi aktifnya akan langsung berakhir.`
      : `Aktifkan kembali akun ${user.name}?`

    if (!window.confirm(message)) return

    setBusyId(user.id)

    try {
      await updateAdminUserStatus(user.id, suspend)
      list.replaceItem(user.id, { is_suspended: suspend })
      toast.success(suspend ? 'Akun dibekukan.' : 'Akun diaktifkan kembali.')
    } catch (error) {
      toast.error(error.message || 'Aksi gagal dilakukan.')
    } finally {
      setBusyId(null)
    }
  }

  async function toggleDetail(user) {
    if (expandedId === user.id) {
      setExpandedId(null)
      return
    }

    setExpandedId(user.id)
    if (details[user.id]) return

    try {
      const { user: detail } = await getAdminUser(user.id)
      setDetails((current) => ({ ...current, [user.id]: detail }))
    } catch (error) {
      toast.error(error.message || 'Detail pengguna gagal dimuat.')
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading">
        <div>
          <h3>Pengelolaan Pengguna</h3>
          <p>{list.total} pengguna terdaftar pada filter ini.</p>
        </div>

        <div className="admin-toolbar">
          <select
            className="admin-select"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            aria-label="Filter status akun"
          >
            <option value="">Semua akun</option>
            <option value="0">Aktif</option>
            <option value="1">Dibekukan</option>
          </select>

          <label className="admin-search">
            <i className="bi bi-search" aria-hidden="true"></i>
            <span className="visually-hidden">Cari pengguna</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama, email, atau NIM"
            />
          </label>
        </div>
      </div>

      <AdminListState list={list} emptyText="Pengguna tidak ditemukan.">
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>NIM / Prodi</th>
                <th>Email kampus</th>
                <th>Saldo</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((user) => {
                const detail = details[user.id]

                return (
                  <Fragment key={user.id}>
                    <tr>
                      <td>
                        <strong>
                          {user.name}
                          {user.is_admin && ' · Admin'}
                        </strong>
                        <small>{user.email}</small>
                      </td>
                      <td>
                        {user.nim || '-'}
                        <small>{user.prodi || ''}</small>
                      </td>
                      <td>{user.campus_verified ? 'Terverifikasi' : 'Belum'}</td>
                      <td>{formatRupiah(user.wallet_balance)}</td>
                      <td>
                        <span
                          className={`admin-status ${user.is_suspended ? 'admin-status-suspended' : 'admin-status-active'}`}
                        >
                          {user.is_suspended ? 'Dibekukan' : 'Aktif'}
                        </span>
                      </td>
                      <td>
                        <span className="admin-inline-actions">
                          <button type="button" className="admin-table-action" onClick={() => toggleDetail(user)}>
                            {expandedId === user.id ? 'Tutup' : 'Detail'}
                          </button>
                          {!user.is_admin && (
                            <button
                              type="button"
                              className={`admin-table-action${user.is_suspended ? '' : ' is-danger'}`}
                              disabled={busyId === user.id}
                              onClick={() => toggleSuspend(user)}
                            >
                              {user.is_suspended ? 'Aktifkan' : 'Bekukan'}
                            </button>
                          )}
                        </span>
                      </td>
                    </tr>

                    {expandedId === user.id && (
                      <tr>
                        <td colSpan={6}>
                          {detail ? (
                            <div className="admin-detail-grid">
                              <div><span>No. HP</span><strong>{detail.phone || '-'}</strong></div>
                              <div><span>Skor kepercayaan</span><strong>{Math.round(Number(detail.trust_score) || 0)}</strong></div>
                              <div><span>Tugas dibuat</span><strong>{detail.tasks_requested_count ?? 0}</strong></div>
                              <div><span>Tugas dikerjakan</span><strong>{detail.tasks_run_count ?? 0}</strong></div>
                              <div><span>Tugas selesai</span><strong>{detail.completed_tasks_count ?? 0}</strong></div>
                              <div><span>Ulasan diterima</span><strong>{detail.received_reviews_count ?? 0}</strong></div>
                              <div><span>Terdaftar</span><strong>{formatDateTime(detail.created_at)}</strong></div>
                            </div>
                          ) : (
                            <small>Memuat detail...</small>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminUsers