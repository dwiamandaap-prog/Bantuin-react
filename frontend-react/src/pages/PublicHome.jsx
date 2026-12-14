import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CampusFilter from '../components/feed/CampusFilter'
import CategoryFilter from '../components/feed/CategoryFilter'
import JobPostList from '../components/feed/JobPostList'
import useCampusFilter from '../hooks/useCampusFilter'
import useRestoreScroll from '../hooks/useRestoreScroll'
import useTaskFeed from '../hooks/useTaskFeed'
import useTaskOptions from '../hooks/useTaskOptions'
import { getPublicTasks } from '../services/taskApi'
import '../styles/feed.css'
import '../styles/tasks.css'

function PublicHome({ refreshKey = 0 }) {
  const { categories, campuses } = useTaskOptions()
  const [campus, setCampus] = useCampusFilter()
  const [category, setCategory] = useState('')

  const params = useMemo(() => ({ category, campus }), [category, campus])

  const feed = useTaskFeed(getPublicTasks, params, { refreshKey })

  useRestoreScroll(feed.status === 'ready')

  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>Beranda</h2>
          <p>Temukan peluang dan bantu teman kampusmu.</p>
        </div>
        <nav className="home-auth-actions" aria-label="Akun">
          <Link className="home-auth-login" to="/login">Masuk</Link>
          <Link className="home-auth-register" to="/register">Daftar</Link>
        </nav>
      </header>

      <section className="home-preview-banner">
        <span className="home-preview-icon">
          <i className="bi bi-eye"></i>
        </span>
        <div>
          <strong>Jelajahi dulu, gabung kapan saja</strong>
          <p>Lihat tugas yang sedang tersedia. Daftar untuk mengambil tugas atau meminta bantuan.</p>
        </div>
        <Link to="/register">Daftar gratis</Link>
      </section>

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
          status={feed.status}
          error={feed.error}
          onRetry={feed.reload}
          hasMore={feed.hasMore}
          loadingMore={feed.loadingMore}
          onLoadMore={feed.loadMore}
          isPublicPreview
          emptyTitle="Belum ada tugas tersedia"
          emptyDescription="Daftar dan jadilah yang pertama meminta bantuan."
        />
      </section>
    </div>
  )
}

export default PublicHome