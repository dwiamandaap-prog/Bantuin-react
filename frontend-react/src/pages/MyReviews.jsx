import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import FeedTabs from '../components/feed/FeedTabs'
import ProfileLayout from '../components/ProfileLayout'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { getMyReviews } from '../services/api'
import { formatDateTime } from '../utils/taskView'
import '../styles/feed.css'
import '../styles/records.css'

const TABS = ['Diterima', 'Diberikan']

function stars(value) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0))
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

function ReviewItem({ review, received }) {
  // Ulasan diterima -> tampilkan pemberi ulasan; diberikan -> tampilkan penerima.
  const person = received ? review.reviewer : review.reviewee
  const name = person?.name || 'Pengguna Bantuin'

  return (
    <article className="rec-card">
      <div className="rec-head">
        <div className="rec-person">
          <span className="rec-avatar" aria-hidden="true">
            {person?.avatar_url ? (
              <img src={person.avatar_url} alt="" />
            ) : (
              name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <div>
            <strong>
              {received ? 'Dari ' : 'Untuk '}
              {person?.id ? <Link to={`/pengguna/${person.id}`}>{name}</Link> : name}
            </strong>
            <p className="rec-meta">{formatDateTime(review.created_at)}</p>
          </div>
        </div>
        <span className="rec-stars" aria-label={`${review.rating} dari 5 bintang`}>
          {stars(review.rating)}
        </span>
      </div>

      {review.comment ? <p>{review.comment}</p> : <p className="rec-meta">Tanpa komentar.</p>}

      {review.task && (
        <p className="rec-meta">
          Tugas: <Link to={`/pekerjaan/${review.task.id}`}>{review.task.title}</Link>
        </p>
      )}
    </article>
  )
}

function MyReviews() {
  const { user, profile } = useAuth()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState(TABS[0])
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)

  const received = activeTab === TABS[0]
  const type = received ? 'received' : 'given'

  const load = useCallback(async () => {
    setState('loading')

    try {
      const result = await getMyReviews({ type })
      setItems(result.reviews)
      setPagination(result.pagination)
      setState('ready')
    } catch (error) {
      setErrorMessage(error.message)
      setState('error')
    }
  }, [type])

  useEffect(() => {
    load()
  }, [load])

  async function loadMore() {
    if (!pagination) return

    setLoadingMore(true)

    try {
      const result = await getMyReviews({ type, page: pagination.currentPage + 1 })
      setItems((current) => [...current, ...result.reviews])
      setPagination(result.pagination)
    } catch (error) {
      toast.error(error.message || 'Ulasan tambahan gagal dimuat.')
    } finally {
      setLoadingMore(false)
    }
  }

  const hasMore = Boolean(pagination && pagination.currentPage < pagination.lastPage)

  return (
    <ProfileLayout user={user} profile={profile} pageTitle="Ulasan Saya" activeSection="reviews">
      <div className="profile-information-header">
        <div>
          <h3>Ulasan Saya</h3>
          <p>Ulasan yang kamu terima dari pengguna lain dan yang kamu berikan setelah tugas selesai.</p>
        </div>
      </div>

      <FeedTabs tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      {state === 'loading' && <p className="rec-empty" role="status">Memuat ulasan...</p>}

      {state === 'error' && (
        <div className="rec-empty" role="alert">
          <p>{errorMessage}</p>
          <button type="button" className="rec-btn" onClick={load}>Coba lagi</button>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <p className="rec-empty">
          {received
            ? 'Belum ada ulasan yang kamu terima. Ulasan muncul setelah tugas selesai dikonfirmasi.'
            : 'Kamu belum memberi ulasan. Beri ulasan dari halaman detail tugas yang sudah selesai.'}
        </p>
      )}

      {state === 'ready' && items.length > 0 && (
        <>
          <p className="rec-meta">{pagination?.total ?? items.length} ulasan</p>
          <div className="rec-list">
            {items.map((review) => (
              <ReviewItem review={review} received={received} key={review.id} />
            ))}
          </div>
        </>
      )}

      {state === 'ready' && hasMore && (
        <div className="rec-more">
          <button type="button" className="rec-btn" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
          </button>
        </div>
      )}
    </ProfileLayout>
  )
}

export default MyReviews