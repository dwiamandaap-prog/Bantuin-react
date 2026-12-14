import { humanizeCategory } from '../../utils/taskView'

function CategoryFilter({
  activeCategory = '',
  onCategoryChange,
  categories = [],
  title = 'Jelajahi Kategori',
  description = 'Pilih sesuai kebutuhanmu',
}) {
  const items = [
    { value: '', label: 'Semua' },
    ...categories.map((category) => ({ value: category, label: humanizeCategory(category) })),
  ]

  return (
    <section className="category-section">
      <div className="category-heading">
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </div>
      <div className="category-list">
        {items.map((item) => (
          <button
            key={item.value || 'all'}
            type="button"
            className={`category-chip${activeCategory === item.value ? ' selected' : ''}`}
            onClick={() => onCategoryChange(item.value)}
            aria-pressed={activeCategory === item.value}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  )
}

export default CategoryFilter