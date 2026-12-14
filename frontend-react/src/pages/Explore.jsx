import { useMemo, useState } from 'react'
import CampusFilter from '../components/feed/CampusFilter'
import CategoryFilter from '../components/feed/CategoryFilter'
import JobPostList from '../components/feed/JobPostList'
import useCampusFilter from '../hooks/useCampusFilter'
import { useAuth } from '../hooks/useAuth'
import useRestoreScroll from '../hooks/useRestoreScroll'
import useTaskFeed from '../hooks/useTaskFeed'
import useTaskOptions from '../hooks/useTaskOptions'
import { getTasks } from '../services/api'
import { getPublicTasks } from '../services/taskApi'
import { getCurrentCoordinates } from '../utils/geolocation'
import '../styles/feed.css'
import '../styles/tasks.css'

function Explore({ isPublicPreview = false, refreshKey = 0 }) {
  const { user } = useAuth()
  const { categories, campuses } = useTaskOptions()

  const [campus, setCampus] = useCampusFilter()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [sortBy, setSortBy] = useState('newest')
  const [urgency, setUrgency] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [radiusKm, setRadiusKm] = useState('5')
  const [coordinates, setCoordinates] = useState(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')

  // Tamu hanya bisa mencari dan memfilter kampus/kategori (endpoint publik).
  const params = useMemo(() => {
    const base = { q: query.trim(), category, campus }

    if (isPublicPreview) return base

    const nearest = sortBy === 'nearest' && coordinates

    return {
      ...base,
      exclude_mine: 1,
      urgency,
      payment_method: paymentMethod,
      min_price: Number(minPrice) > 0 ? Number(minPrice) : '',
      max_price: Number(maxPrice) > 0 ? Number(maxPrice) : '',
      sort_by: nearest || sortBy !== 'nearest' ? sortBy : 'newest',
      ...(nearest ? { lat: coordinates.lat, lng: coordinates.lng, radius_km: radiusKm } : {}),
    }
  }, [
    isPublicPreview, query, category, campus, sortBy, urgency, paymentMethod,
    minPrice, maxPrice, radiusKm, coordinates,
  ])

  const feed = useTaskFeed(isPublicPreview ? getPublicTasks : getTasks, params, {
    debounceMs: 350,
    refreshKey,
  })

  useRestoreScroll(feed.status === 'ready')

  async function requestLocation() {
    setLocationError('')
    setLocating(true)

    try {
      setCoordinates(await getCurrentCoordinates())
      setSortBy('nearest')
    } catch (error) {
      setLocationError(error.message)
    } finally {
      setLocating(false)
    }
  }

  function resetFilters() {
    setSortBy('newest')
    setUrgency('')
    setPaymentMethod('')
    setMinPrice('')
    setMaxPrice('')
    setRadiusKm('5')
    setCoordinates(null)
    setLocationError('')
  }

  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>Jelajahi</h2>
          <p>
            {isPublicPreview
              ? 'Lihat tugas yang tersedia. Daftar untuk mengambil tugas.'
              : 'Temukan tugas dan peluang bantuan dari mahasiswa UNESA.'}
          </p>
        </div>
      </header>

      <section className="explore-search">
        <i className="bi bi-search" aria-hidden="true"></i>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari judul atau deskripsi tugas"
          aria-label="Cari tugas"
        />
      </section>

      <CampusFilter campuses={campuses} activeCampus={campus} onCampusChange={setCampus} />

      <CategoryFilter
        categories={categories}
        activeCategory={category}
        onCategoryChange={setCategory}
        title="Filter kategori"
        description=""
      />

      {!isPublicPreview && (
        <>
          <section className="explore-filter-bar">
            <span>Semua tugas</span>
            <button
              type="button"
              className={`explore-filter-toggle ${isFilterOpen ? 'is-open' : ''}`}
              aria-expanded={isFilterOpen}
              aria-controls="explore-filter-panel"
              onClick={() => setIsFilterOpen((open) => !open)}
            >
              <i className="bi bi-sliders" aria-hidden="true"></i>
              Filter
              <i className={`bi bi-chevron-${isFilterOpen ? 'up' : 'down'}`} aria-hidden="true"></i>
            </button>
          </section>

          {isFilterOpen && (
            <section className="explore-filter-panel" id="explore-filter-panel">
              <label>
                <span>Urutkan berdasarkan</span>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="newest">Terbaru</option>
                  <option value="price_asc">Upah termurah</option>
                  <option value="price_desc">Upah tertinggi</option>
                  <option value="nearest" disabled={!coordinates}>Jarak terdekat</option>
                </select>
              </label>

              <label>
                <span>Tingkat urgensi</span>
                <select value={urgency} onChange={(event) => setUrgency(event.target.value)}>
                  <option value="">Semua urgensi</option>
                  <option value="low">Santai</option>
                  <option value="normal">Normal</option>
                  <option value="high">Mendesak</option>
                </select>
              </label>

              <label>
                <span>Cara pembayaran</span>
                <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  <option value="">Semua</option>
                  <option value="midtrans">Online (Midtrans)</option>
                  <option value="cash">Cash</option>
                </select>
              </label>

              <label>
                <span>Upah minimum (Rp)</span>
                <input type="number" min="0" step="1000" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
              </label>

              <label>
                <span>Upah maksimum (Rp)</span>
                <input type="number" min="0" step="1000" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
              </label>

              <div className="explore-location-hint">
                {coordinates ? (
                  <label>
                    <span>Radius dari lokasimu</span>
                    <select value={radiusKm} onChange={(event) => setRadiusKm(event.target.value)}>
                      <option value="1">1 km</option>
                      <option value="3">3 km</option>
                      <option value="5">5 km</option>
                      <option value="10">10 km</option>
                    </select>
                  </label>
                ) : (
                  <>
                    <p>Izinkan lokasi perangkat untuk mengurutkan berdasarkan jarak.</p>
                    <button type="button" onClick={requestLocation} disabled={locating}>
                      {locating ? 'Mengambil lokasi...' : 'Gunakan lokasi saya'}
                    </button>
                  </>
                )}
                {locationError && <small>{locationError}</small>}
              </div>

              <div className="explore-filter-actions">
                <button type="button" className="explore-filter-reset" onClick={resetFilters}>
                  Reset filter
                </button>
                <button type="button" className="explore-filter-apply" onClick={() => setIsFilterOpen(false)}>
                  Tutup
                </button>
              </div>
            </section>
          )}
        </>
      )}

      <section className="feed-posts">
        <div className="posts-heading">
          <div>
            <h3>Semua tugas</h3>
            <p>Pilih tugas yang sesuai dengan waktumu.</p>
          </div>
          <span className="posts-count">
            {feed.pagination?.total ?? feed.tasks.length} tugas
          </span>
        </div>

        <JobPostList
          tasks={feed.tasks}
          status={feed.status}
          error={feed.error}
          onRetry={feed.reload}
          hasMore={feed.hasMore}
          loadingMore={feed.loadingMore}
          onLoadMore={feed.loadMore}
          currentUserId={user?.id}
          isPublicPreview={isPublicPreview}
          emptyTitle="Tidak ada tugas yang cocok"
          emptyDescription="Coba ubah kata pencarian, kampus, atau filter."
        />
      </section>
    </div>
  )
}

export default Explore