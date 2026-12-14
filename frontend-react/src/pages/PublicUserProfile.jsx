import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ReportForm from '../components/ReportForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { createReport, getUserReviews } from '../services/api'
import { getPublicProfile } from '../services/userApi'
import { REVIEW_REPORT_REASON } from '../utils/reportReasons'
import { formatDateTime, formatRupiah, humanizeCategory } from '../utils/taskView'
import '../styles/public-user-profile.css'
import '../styles/task-feedback.css'

function renderStars(value) {
  const rating = Math.max(0, Math.min(5, Math.round(Number(value) || 0)))
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

function firstError(error) {
  const fieldMessage = Object.values(error?.errors || {}).flat()[0]
  return fieldMessage || error?.message || 'Terjadi kesalahan.'
}

function PublicUserProfile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user: currentUser } = useAuth()

  const [state, setState] = useState('loading') // loading | ready | notfound | error
  const [errorMessage, setErrorMessage] = useState('')
  const [profile, setProfile] = useState(null)
  const [reviews, setReviews] = useState({ items: [], page: 1, lastPage: 1 })
  const [loadingMore, setLoadingMore] = useState(false)
  const [reportingProfile, setReportingProfile] = useState(false)
  const [reportingReviewId, setReportingReviewId] = useState(null)

  const load = useCallback(async () => {
    setState('loading')

    try {
      const [profileData, reviewData] = await Promise.all([
        getPublicProfile(userId),
        getUserReviews(userId, { page: 1 }),
      ])

      setProfile(profileData)
      setReviews({
        items: reviewData.reviews,
        page: 1,
        lastPage: reviewData.pagination?.lastPage ?? 1,
      })
      setState('ready')
    } catch (error) {
      setErrorMessage(error.message)
      setState([403, 404].includes(error.status) ? 'notfound' : 'error')
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  async function loadMoreReviews() {
    setLoadingMore(true)

    try {
      const next = reviews.page + 1
      const result = await getUserReviews(userId, { page: next })
      setReviews((current) => ({
        items: [...current.items, ...result.reviews],
        page: next,
        lastPage: result.pagination?.lastPage ?? next,
      }))
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setLoadingMore(false)
    }
  }

  function goBack() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/beranda/jelajahi')
  }

  async function reportProfile(reason, description) {
    try {
      await createReport({ reported_user_id: profile.id, reason, description })
      toast.success('Laporan terkirim. Admin akan meninjaunya.')
      setReportingProfile(false)
    } catch (error) {
      toast.error(firstError(error))
      throw error
    }
  }

  async function reportReview(review, _reason, description) {
    try {
      await createReport({
        reported_user_id: review.reviewer_id,
        task_id: review.task_id,
        reason: REVIEW_REPORT_REASON,
        description,
      })
      toast.success('Laporan ulasan terkirim. Admin akan meninjaunya.')
      setReportingReviewId(null)
    } catch (error) {
      toast.error(firstError(error))
      throw error
    }
  }

  if (state === 'loading') {
    return (
      <main className="public-user-page">
        <section className="public-user-empty" role="status">
          <i className="bi bi-hourglass-split" aria-hidden="true" />
          <h1>Memuat profil...</h1>
        </section>
      </main>
    )
  }

  if (state !== 'ready' || !profile) {
    return (
      <main className="public-user-page">
        <button type="button" className="public-user-back" onClick={goBack}>← Kembali</button>
        <section className="public-user-empty">
          <i className="bi bi-person-x" aria-hidden="true" />
          <h1>{state === 'notfound' ? 'Pengguna tidak ditemukan' : 'Profil gagal dimuat'}</h1>
          <p>
            {state === 'notfound'
              ? 'Profil ini tidak tersedia atau akunnya sudah tidak aktif.'
              : errorMessage}
          </p>
          {state === 'error' && (
            <button type="button" className="fb-btn fb-btn-secondary" onClick={load}>Coba lagi</button>
          )}
        </section>
      </main>
    )
  }

  const isSelf = Number(profile.id) === Number(currentUser?.id)
  const trustScore = Math.round(Number(profile.trust_score) || 0)

  return (
    <main className="public-user-page">
      <button type="button" className="public-user-back" onClick={goBack}>← Kembali</button>

      <section className="public-user-card">
        <div className="public-user-heading">
          <div className="public-user-avatar">
            {profile.avatar_url ? (
              <img className="post-avatar-image" src={profile.avatar_url} alt="" />
            ) : (
              (profile.name || '?').trim().charAt(0).toUpperCase()
            )}
          </div>
          <div className="public-user-identity">
            <h1>{profile.name}</h1>
            <p>{[profile.prodi, profile.fakultas].filter(Boolean).join(' · ') || 'Mahasiswa UNESA'}</p>
            {profile.campus_verified && (
              <span className="public-user-verified">
                <i className="bi bi-patch-check" aria-hidden="true" /> Email kampus terverifikasi
              </span>
            )}
          </div>
        </div>

        <p className="public-user-score-note">
          Skor kepercayaan dihitung dari ulasan, jumlah tugas selesai, dan riwayat akun. Anggota sejak{' '}
          {formatDateTime(profile.member_since)}.
        </p>

        <div className="public-user-stats is-four">
          <div>
            <strong>{profile.average_rating != null ? Number(profile.average_rating).toFixed(1) : '—'}</strong>
            <span>Rata-rata ulasan ({profile.review_count})</span>
          </div>
          <div>
            <strong>{profile.completed_tasks_count}</strong>
            <span>Tugas selesai</span>
          </div>
          <div>
            <strong>{trustScore}</strong>
            <span>Skor kepercayaan</span>
          </div>
          <div>
            <strong>{profile.tasks_created_count}</strong>
            <span>Tugas dibuat</span>
          </div>
        </div>

        <div className="fb-profile-actions">
          {isSelf ? (
            <Link className="fb-btn fb-btn-secondary" to="/profil">Lihat profilku</Link>
          ) : (
            !reportingProfile && (
              <button type="button" className="fb-btn fb-btn-secondary" onClick={() => setReportingProfile(true)}>
                <i className="bi bi-flag" aria-hidden="true" />&nbsp;Laporkan pengguna
              </button>
            )
          )}
        </div>
      </section>

      {reportingProfile && (
        <section className="fb-profile-report">
          <ReportForm
            title={`Laporkan ${profile.name}`}
            onSubmit={reportProfile}
            onCancel={() => setReportingProfile(false)}
          />
        </section>
      )}

      <section className="public-user-reviews" aria-labelledby="public-user-reviews-title">
        <div className="public-user-section-heading">
          <div>
            <h2 id="public-user-reviews-title">Ulasan yang diterima</h2>
            <p>Ulasan dari pengguna setelah tugas selesai dikonfirmasi.</p>
          </div>
          <span>{profile.review_count} ulasan</span>
        </div>

        {reviews.items.length ? (
          <div className="public-user-review-list">
            {reviews.items.map((review) => (
              <article className="public-user-review" key={review.id}>
                <div className="public-user-review-heading">
                  <div className="public-user-reviewer-avatar">
                    {review.reviewer?.avatar_url ? (
                      <img className="post-avatar-image" src={review.reviewer.avatar_url} alt="" />
                    ) : (
                      (review.reviewer?.name || 'P').trim().charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="public-user-reviewer-details">
                    <Link className="public-user-reviewer-name" to={`/pengguna/${review.reviewer_id}`}>
                      {review.reviewer?.name || 'Pengguna Bantuin'}
                    </Link>
                    <span>{formatDateTime(review.created_at)}</span>
                  </div>
                  <div className="public-user-review-rating" aria-label={`${review.rating} dari 5 bintang`}>
                    <span aria-hidden="true">{renderStars(review.rating)}</span>
                    <strong>{Number(review.rating).toFixed(1)}</strong>
                  </div>
                </div>

                <div className="public-user-review-job">
                  Tugas: <strong>{review.task?.title || 'Tugas selesai'}</strong>
                </div>

                {review.comment ? (
                  <p className="public-user-review-text">“{review.comment}”</p>
                ) : (
                  <p className="public-user-review-text public-user-review-empty-text">
                    Tidak ada komentar tertulis.
                  </p>
                )}

                <div className="public-user-review-footer">
                  <span className="public-user-review-completed">
                    <i className="bi bi-check-circle-fill" /> Transaksi selesai
                  </span>
                  {!isSelf && Number(review.reviewer_id) !== Number(currentUser?.id) && (
                    <button
                      type="button"
                      className="public-user-review-report"
                      onClick={() => setReportingReviewId(reportingReviewId === review.id ? null : review.id)}
                    >
                      Laporkan ulasan
                    </button>
                  )}
                </div>

                {reportingReviewId === review.id && (
                  <div className="fb-review-report-box">
                    <ReportForm
                      title="Laporkan ulasan ini"
                      hint="Laporan ditujukan kepada penulis ulasan dan ditinjau admin."
                      reasons={[REVIEW_REPORT_REASON]}
                      onSubmit={(reason, description) => reportReview(review, reason, description)}
                      onCancel={() => setReportingReviewId(null)}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="public-user-empty public-user-reviews-empty">
            <i className="bi bi-chat-square-heart" />
            <strong>Belum ada ulasan</strong>
            <p>Ulasan akan muncul setelah pengguna menyelesaikan tugas dan memberi penilaian.</p>
          </div>
        )}

        {reviews.page < reviews.lastPage && (
          <div className="fb-more">
            <button type="button" className="fb-btn fb-btn-secondary" onClick={loadMoreReviews} disabled={loadingMore}>
              {loadingMore ? 'Memuat...' : 'Muat ulasan lainnya'}
            </button>
          </div>
        )}
      </section>

      <section className="public-user-jobs">
        <div className="public-user-section-heading">
          <div>
            <h2>Tugas yang sedang tersedia</h2>
            <p>Tugas dari pengguna ini yang masih bisa diambil.</p>
          </div>
          <span>{profile.open_tasks.length}</span>
        </div>

        {profile.open_tasks.length ? (
          profile.open_tasks.map((task) => (
            <Link className="public-user-job" to={`/pekerjaan/${task.id}`} key={task.id}>
              <div className="public-user-job-top">
                <span>{humanizeCategory(task.category)}</span>
                <span className="public-user-job-status">{task.payment_method === 'cash' ? 'Cash' : 'Online'}</span>
              </div>
              <h3>{task.title}</h3>
              <div className="public-user-job-meta">
                <span><i className="bi bi-geo-alt" /> {task.pickup_label || 'Lokasi belum ditentukan'}</span>
                <strong className="fb-open-task-price">{formatRupiah(task.final_price)}</strong>
              </div>
            </Link>
          ))
        ) : (
          <div className="public-user-empty">
            <i className="bi bi-inbox" />
            <strong>Tidak ada tugas tersedia</strong>
            <p>Pengguna ini belum memiliki tugas yang terbuka saat ini.</p>
          </div>
        )}
      </section>
    </main>
  )
}

export default PublicUserProfile