import { FALLBACK_CAMPUSES } from '../../utils/campus'
import '../../styles/campus.css'

function CampusFilter({ campuses = FALLBACK_CAMPUSES, activeCampus = '', onCampusChange }) {
  const items = [{ value: '', label: 'Semua kampus' }, ...campuses]

  return (
    <section className="category-section campus-filter">
      <div className="category-heading">
        <strong>Kampus</strong>
        <span>Pilih lokasi kampus UNESA</span>
      </div>
      <div className="category-list">
        {items.map((item) => (
          <button
            key={item.value || 'all'}
            type="button"
            className={`category-chip${activeCampus === item.value ? ' selected' : ''}`}
            onClick={() => onCampusChange(item.value)}
            aria-pressed={activeCampus === item.value}
          >
            {item.value && <i className="bi bi-building" aria-hidden="true"></i>}
            {item.label}
          </button>
        ))}
      </div>
    </section>
  )
}

export default CampusFilter