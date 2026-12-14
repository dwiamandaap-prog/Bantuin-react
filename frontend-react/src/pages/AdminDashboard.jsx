import { useSearchParams } from 'react-router-dom'
import AdminAuditLogs from '../components/admin/AdminAuditLogs'
import AdminDisputes from '../components/admin/AdminDisputes'
import AdminJobs from '../components/admin/AdminJobs'
import AdminOverview from '../components/admin/AdminOverview'
import AdminPayments from '../components/admin/AdminPayments'
import AdminReports from '../components/admin/AdminReports'
import AdminSidebar from '../components/admin/AdminSidebar'
import AdminUsers from '../components/admin/AdminUsers'
import AdminWithdrawals from '../components/admin/AdminWithdrawals'
import { useAuth } from '../hooks/useAuth'
import '../styles/admin.css'
import '../styles/admin-extra.css'

const SECTION_TITLES = {
  overview: 'Ringkasan',
  users: 'Pengguna',
  jobs: 'Tugas',
  reports: 'Laporan',
  disputes: 'Sengketa',
  payments: 'Pembayaran',
  withdrawals: 'Penarikan',
  audit: 'Audit log',
}

function AdminDashboard() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedSection = searchParams.get('section')
  const activeSection = Object.prototype.hasOwnProperty.call(SECTION_TITLES, requestedSection)
    ? requestedSection
    : 'overview'

  function changeSection(section) {
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)

      if (section === 'overview') {
        nextParams.delete('section')
      } else {
        nextParams.set('section', section)
      }

      return nextParams
    })
  }

  function renderSection() {
    switch (activeSection) {
      case 'users':
        return <AdminUsers />
      case 'jobs':
        return <AdminJobs />
      case 'reports':
        return <AdminReports />
      case 'disputes':
        return <AdminDisputes />
      case 'payments':
        return <AdminPayments />
      case 'withdrawals':
        return <AdminWithdrawals />
      case 'audit':
        return <AdminAuditLogs />
      default:
        return <AdminOverview onNavigate={changeSection} />
    }
  }

  return (
    <div className="admin-app">
      <AdminSidebar activeSection={activeSection} onSectionChange={changeSection} />

      <main className="admin-main">
        <header className="admin-page-header">
          <div>
            <h1>{SECTION_TITLES[activeSection]}</h1>
          </div>
          <span className="admin-account-badge">
            <i className="bi bi-person-gear"></i>
            {user?.name || 'Admin'}
          </span>
        </header>

        {/* key: pindah menu selalu memuat ulang data bagian tersebut */}
        <div key={activeSection}>{renderSection()}</div>
      </main>
    </div>
  )
}

export default AdminDashboard