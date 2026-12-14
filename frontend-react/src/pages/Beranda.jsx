import { useMemo, useState } from 'react'
import CampusFilter from '../components/feed/CampusFilter'
import CategoryFilter from '../components/feed/CategoryFilter'
import FeedTabs from '../components/feed/FeedTabs'
import JobPostList from '../components/feed/JobPostList'
import useCampusFilter from '../hooks/useCampusFilter'
import { useAuth } from '../hooks/useAuth'
import useRestoreScroll from '../hooks/useRestoreScroll'
import useTaskFeed from '../hooks/useTaskFeed'
import useTaskOptions from '../hooks/useTaskOptions'
import { getTasks } from '../services/api'
import { getCurrentCoordinates } from '../utils/geolocation'
import '../styles/feed.css'
import '../styles/tasks.css'

const TABS = ['Terbaru', 'Terdekat']

function Beranda({ refreshKey = 0 }) {
  const { user } = useAuth()
  const { categories, campuses } = useTaskOptions()

  const [campus, setCampus] = useCampusFilter()
  const [activeTab, setActiveTab] = useState('Terbaru')
  const [category, setCategory] = useState('')
  const [coordinates, setCoordinates] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locating, setLocating] = useState(false)

  const params = useMemo(() => {
    const base = { exclude_mine: 1, category, campus }

    if (activeTab === 'Terdekat' && coordinates) {
      return { ...base, lat: coordinates.lat, lng: coordinates.lng, radius_km: 5, sort_by: 'nearest' }
    }

    return { ...base, sort_by: 'newest' }
  }, [activeTab, category, campus, coordinates])

  const waitingForLocation = activeTab === 'Terdekat' && !coordinates

  const feed = useTaskFeed(getTasks, params, {
    enabled: !waitingForLocation,
    refreshKey,
  })

  useRestoreScroll(feed.status === 'ready')

  async function handleTabChange(tab) {
    setActiveTab(tab)
    setLocationError('')

    if (tab === 'Terdekat' && !coordinates) {
      setLocating(true)

      try {
        setCoordinates(await getCurrentCoordinates())
      } catch (error) {
        setLocationError(error.message)
        setActiveTab('Terbaru')
      } finally {
        setLocating(false)
      }
    }
  }

  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>Beranda</h2>
          <p>Temukan peluang dan bantu teman kampusmu.</p>
        </div>
        <button
          type="button"
          className="feed-refresh"
          onClick={feed.reload}
          aria-label="Muat ulang daftar tugas"
          title="Muat ulang"
          disabled={feed.status === 'loading'}
        >
          <i className="bi bi-arrow-clockwise"></i>
        </button>
      </header>

      <FeedTabs tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />

      {locating && <p className="feed-inline-note" role="status">Mengambil lokasimu...</p>}
      {locationError && <p className="feed-inline-error" role="alert">{locationError}</p>}
      {activeTab === 'Terdekat' && coordinates && (
        <p className="feed-inline-note">Menampilkan tugas dalam radius 5 km dari lokasimu.</p>
      )}

      <CampusFilter campuses={campuses} activeCampus={campus} onCampusChange={setCampus} />

      <CategoryFilter
        categories={categories}
        activeCategory={category}
        onCategoryChange={setCategory}
      />

      <section className="feed-posts">
        <div className="posts-heading">
          <div>
            <h3>Butuh Bantuan</h3>
            <p>Tugas dari mahasiswa UNESA</p>
          </div>
          <span className="posts-count">
            {feed.pagination?.total ?? feed.tasks.length} tugas
          </span>
        </div>

        <JobPostList
          tasks={feed.tasks}
          status={waitingForLocation ? 'loading' : feed.status}
          error={feed.error}
          onRetry={feed.reload}
          hasMore={feed.hasMore}
          loadingMore={feed.loadingMore}
          onLoadMore={feed.loadMore}
          currentUserId={user?.id}
          emptyTitle="Belum ada tugas yang cocok"
          emptyDescription="Coba ganti kampus atau kategori, atau jadilah yang pertama meminta bantuan lewat tombol +."
        />
      </section>
    </div>
  )
}

export default Beranda