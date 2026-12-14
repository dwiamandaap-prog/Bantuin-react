import { Link } from 'react-router-dom'

const ADMIN_SECTIONS = [
  { id: 'overview', label: 'Ringkasan', icon: 'bi-grid-1x2' },
  { id: 'users', label: 'Pengguna', icon: 'bi-people' },
  { id: 'jobs', label: 'Tugas', icon: 'bi-briefcase' },
  { id: 'reports', label: 'Laporan', icon: 'bi-flag' },
  { id: 'disputes', label: 'Sengketa', icon: 'bi-shield-exclamation' },
  { id: 'payments', label: 'Pembayaran', icon: 'bi-credit-card' },
  { id: 'withdrawals', label: 'Penarikan', icon: 'bi-wallet2' },
  { id: 'audit', label: 'Audit log', icon: 'bi-journal-text' },
]

function AdminSidebar({ activeSection, onSectionChange }) {
  return (
    <aside className="admin-sidebar">
      <Link className="admin-brand" to="/">
        Bantu<span>in.</span>
        <small>ADMIN</small>
      </Link>

      <nav className="admin-navigation" aria-label="Navigasi admin">
        {ADMIN_SECTIONS.map((section) => (
          <button
            type="button"
            className={`admin-nav-link${activeSection === section.id ? ' active' : ''}`}
            aria-current={activeSection === section.id ? 'page' : undefined}
            key={section.id}
            onClick={() => onSectionChange(section.id)}
          >
            <i className={`bi ${section.icon}`}></i>
            <span>{section.label}</span>
          </button>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <Link to="/">Kembali ke website</Link>
      </div>
    </aside>
  )
}

export default AdminSidebar