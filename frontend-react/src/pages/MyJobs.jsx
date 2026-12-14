import { useMemo, useState } from 'react'
import FeedTabs from '../components/feed/FeedTabs'
import JobPostList from '../components/feed/JobPostList'
import useAutoRefresh from '../hooks/useAutoRefresh'
import { useAuth } from '../hooks/useAuth'
import useTaskFeed from '../hooks/useTaskFeed'
import { getMyTasks } from '../services/api'
import '../styles/feed.css'
import '../styles/tasks.css'

// Fungsi modul (identitas stabil) agar useTaskFeed tidak memuat ulang terus.
const fetchCreated = (params) => getMyTasks('requester', params)
const fetchTaken = (params) => getMyTasks('runner', params)

const STATUS_FILTERS = {
  all: { label: 'Semua', status: '' },
  active: { label: 'Berjalan', status: 'pending,claimed,in_progress,delivered,disputed' },
  done: { label: 'Selesai', status: 'confirmed' },
  closed: { label: 'Dibatalkan / kedaluwarsa', status: 'cancelled,expired' },
}

function MyJobs({ refreshKey = 0 }) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('Dibuat')
  const [statusFilter, setStatusFilter] = useState('active')

  const params = useMemo(
    () => ({ status: STATUS_FILTERS[statusFilter].status }),
    [statusFilter],
  )

  const feed = useTaskFeed(activeTab === 'Dibuat' ? fetchCreated : fetchTaken, params, {
    refreshKey,
  })

  // Status tugas (diambil, dibayar, dst.) diperbarui otomatis tanpa layar loading.
  useAutoRefresh(feed.refresh, { intervalMs: 15000 })

  const isCreatedTab = activeTab === 'Dibuat'

  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>Pekerjaan Saya</h2>
          <p>Kelola tugas yang kamu buat dan tugas yang kamu ambil.</p>
        </div>
        <button
          type="button"
          className="feed-refresh"
          onClick={feed.reload}
          aria-label="Muat ulang"
          title="Muat ulang"
          disabled={feed.status === 'loading'}
        >
          <i className="bi bi-arrow-clockwise"></i>
        </button>
      </header>

      <FeedTabs tabs={['Dibuat', 'Diambil']} activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="my-jobs-filter" role="group" aria-label="Filter status">
        {Object.entries(STATUS_FILTERS).map(([key, filter]) => (
          <button
            key={key}
            type="button"
            className={`category-chip${statusFilter === key ? ' selected' : ''}`}
            aria-pressed={statusFilter === key}
            onClick={() => setStatusFilter(key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <section className="feed-posts">
        <div className="posts-heading">
          <div>
            <h3>{isCreatedTab ? 'Tugas yang kamu buat' : 'Tugas yang kamu ambil'}</h3>
            <p>
              {isCreatedTab
                ? 'Buka tugas untuk membayar, mengonfirmasi, atau mengubahnya.'
                : 'Buka tugas untuk mulai bekerja dan menandai selesai.'}
            </p>
          </div>
          <span className="posts-count">{feed.pagination?.total ?? feed.tasks.length}</span>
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
          showRole
          emptyTitle={isCreatedTab ? 'Belum ada tugas buatanmu' : 'Belum ada tugas yang kamu ambil'}
          emptyDescription={
            isCreatedTab
              ? 'Tekan tombol + untuk meminta bantuan.'
              : 'Ambil tugas dari Beranda atau Jelajahi.'
          }
        />
      </section>
    </div>
  )
}

export default MyJobs