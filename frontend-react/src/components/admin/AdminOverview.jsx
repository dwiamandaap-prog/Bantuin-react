import { useCallback, useEffect, useState } from 'react'
import { getAdminDashboard } from '../../services/api'
import { formatRupiah } from '../../utils/taskView'

function AdminOverview({ onNavigate }) {
  const [stats, setStats] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setState('loading')

    try {
      const result = await getAdminDashboard()
      setStats(result.data)
      setState('ready')
    } catch (loadError) {
      setError(loadError.message || 'Ringkasan gagal dimuat.')
      setState('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (state === 'loading') {
    return <p className="admin-state" role="status">Memuat ringkasan...</p>
  }

  if (state === 'error' || !stats) {
    return (
      <div className="admin-state" role="alert">
        <p>{error}</p>
        <button type="button" onClick={load}>Coba lagi</button>
      </div>
    )
  }

  const statistics = [
    { label: 'Total pengguna', value: stats.total_users, icon: 'bi-people', section: 'users' },
    { label: 'Akun dibekukan', value: stats.suspended_users, icon: 'bi-person-exclamation', section: 'users' },
    { label: 'Total tugas', value: stats.total_tasks, icon: 'bi-briefcase', section: 'jobs' },
    { label: 'Tugas aktif', value: stats.active_tasks, icon: 'bi-lightning-charge', section: 'jobs' },
    { label: 'Tugas selesai', value: stats.completed_tasks, icon: 'bi-check2-circle', section: 'jobs' },
    { label: 'Sengketa terbuka', value: stats.open_disputes, icon: 'bi-shield-exclamation', section: 'disputes' },
    { label: 'Laporan menunggu', value: stats.pending_reports, icon: 'bi-flag', section: 'reports' },
    { label: 'Penarikan menunggu', value: stats.pending_withdrawals, icon: 'bi-wallet2', section: 'withdrawals' },
    { label: 'Dana ditahan', value: formatRupiah(stats.total_gmv_held), icon: 'bi-safe', section: 'payments' },
  ]

  const reviewRows = [
    {
      section: 'disputes',
      icon: 'bi-shield-exclamation',
      tone: 'danger',
      title: 'Sengketa menunggu keputusan',
      detail: `${stats.open_disputes} sengketa terbuka · ${stats.disputed_tasks} tugas berstatus sengketa`,
    },
    {
      section: 'reports',
      icon: 'bi-flag',
      tone: 'danger',
      title: 'Laporan masuk',
      detail: `${stats.pending_reports} laporan belum ditinjau`,
    },
    {
      section: 'withdrawals',
      icon: 'bi-wallet2',
      tone: 'warning',
      title: 'Penarikan saldo',
      detail: `${stats.pending_withdrawals} permintaan · ${formatRupiah(stats.pending_withdrawals_amount)}`,
    },
    {
      section: 'users',
      icon: 'bi-person-exclamation',
      tone: 'warning',
      title: 'Akun dibekukan',
      detail: `${stats.suspended_users} akun sedang dibekukan`,
    },
  ]

  return (
    <>
      <section className="admin-stat-grid" aria-label="Ringkasan statistik">
        {statistics.map((statistic) => (
          <article className="admin-stat-card" key={statistic.label}>
            <span className="admin-stat-icon">
              <i className={`bi ${statistic.icon}`}></i>
            </span>
            <span className="admin-stat-label">{statistic.label}</span>
            <strong>{statistic.value}</strong>
            <button type="button" onClick={() => onNavigate(statistic.section)}>
              Lihat detail
              <i className="bi bi-arrow-right"></i>
            </button>
          </article>
        ))}
      </section>

      <section className="admin-overview-grid">
        <article className="admin-panel-card">
          <div className="admin-panel-heading">
            <div>
              <h3>Perlu ditinjau</h3>
              <p>Hal yang membutuhkan perhatian admin.</p>
            </div>
          </div>

          {reviewRows.map((row) => (
            <button
              type="button"
              className="admin-review-row"
              key={row.section + row.title}
              onClick={() => onNavigate(row.section)}
            >
              <span className={`admin-review-icon ${row.tone}`}>
                <i className={`bi ${row.icon}`}></i>
              </span>
              <span>
                <strong>{row.title}</strong>
                <small>{row.detail}</small>
              </span>
              <i className="bi bi-chevron-right"></i>
            </button>
          ))}
        </article>

        <article className="admin-panel-card admin-guidance-card">
          <span className="admin-guidance-icon">
            <i className="bi bi-shield-check"></i>
          </span>
          <h3>Jaga komunitas tetap aman</h3>
          <p>
            Periksa bukti dan riwayat transaksi sebelum memutuskan sengketa. Setiap keputusan
            tercatat di audit log.
          </p>
          <button type="button" onClick={() => onNavigate('disputes')}>
            Tinjau sengketa
          </button>
        </article>
      </section>
    </>
  )
}

export default AdminOverview