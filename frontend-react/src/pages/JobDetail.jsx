import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import RunnerLiveTracker from '../components/RunnerLiveTracker'
import RunnerSelfTracker from '../components/RunnerSelfTracker'
import TaskActionPanel from '../components/TaskActionPanel'
import TaskFeedbackPanel from '../components/TaskFeedbackPanel'
import TaskLiveMap from '../components/TaskLiveMap'
import TaskPointsList from '../components/TaskPointsList'
import useAutoRefresh from '../hooks/useAutoRefresh'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { getTask } from '../services/api'
import { getCampusLabel } from '../utils/campus'
import { formatRouteDistance } from '../utils/geo'
import {
  TERMINAL_STATUSES,
  formatDateTime,
  formatRupiah,
  getStatusLabel,
  getStatusTone,
  getTaskRole,
  getUrgencyLabel,
  humanizeCategory,
  isCashTask,
  isLiveTrackingActive,
} from '../utils/taskView'
import '../styles/job-detail.css'
import '../styles/task-feedback.css'
import '../styles/tasks.css'

const PROGRESS_STEPS = [
  { status: 'pending', label: 'Dipublikasikan' },
  { status: 'claimed', label: 'Diambil' },
  { status: 'in_progress', label: 'Dikerjakan' },
  { status: 'delivered', label: 'Menunggu konfirmasi' },
  { status: 'confirmed', label: 'Selesai' },
]

function JobDetail({ onEditTask, refreshKey = 0 }) {
  const { taskId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user, isAuthenticated, isLoading: authLoading, refreshUser } = useAuth()

  const [task, setTask] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | notfound | error
  const [errorMessage, setErrorMessage] = useState('')
  const taskRef = useRef(null)

  const loadTask = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAuthenticated) return

      if (!silent) {
        taskRef.current = null
        setState('loading')
      }

      try {
        const data = (await getTask(taskId)).task

        const previous = taskRef.current
        taskRef.current = data
        setTask(data)
        setState('ready')

        // Pembaruan otomatis: beri tahu user bila status berubah.
        if (silent && previous && previous.status !== data.status) {
          toast.info(`Status tugas berubah: ${getStatusLabel(data)}.`)

          if (data.status === 'confirmed' && Number(data.runner_id) === Number(user?.id)) {
            refreshUser().catch((error) => console.error(error))
          }
        }
      } catch (error) {
        if (silent && ![403, 404].includes(error.status)) return

        setErrorMessage(error.message)
        setState([403, 404].includes(error.status) ? 'notfound' : 'error')
      }
    },
    [taskId, isAuthenticated, user?.id, toast, refreshUser],
  )

  useEffect(() => {
    if (authLoading || !isAuthenticated) return
    loadTask()
  }, [loadTask, refreshKey, authLoading, isAuthenticated])

  const role = task ? getTaskRole(task, user?.id) : 'guest'
  const isParticipant = role === 'requester' || role === 'runner'

  // Requester & runner melihat perubahan status tanpa perlu refresh manual.
  useAutoRefresh(() => loadTask({ silent: true }), {
    intervalMs: 6000,
    enabled: state === 'ready' && isParticipant && !TERMINAL_STATUSES.includes(task?.status),
  })

  function goBack() {
    if (window.history.length > 1) navigate(-1)
    else navigate('/beranda/jelajahi')
  }

  // Gabungkan hasil aksi (klaim, bayar, dst.) tanpa kehilangan data lain.
  function mergeTask(patch) {
    setTask((current) => {
      const merged = { ...current, ...patch }
      taskRef.current = merged
      return merged
    })
  }

  // Detail tugas (beserta peta & koordinat) hanya untuk pengguna yang login.
  if (authLoading) {
    return (
      <main className="job-detail-page">
        <section className="job-detail-empty" role="status">
          <i className="bi bi-hourglass-split" aria-hidden="true"></i>
          <h2>Memeriksa sesi akun...</h2>
        </section>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: { pathname: `/pekerjaan/${taskId}` } }} />
  }

  if (state === 'loading') {
    return (
      <main className="job-detail-page">
        <section className="job-detail-empty" role="status">
          <i className="bi bi-hourglass-split" aria-hidden="true"></i>
          <h2>Memuat tugas...</h2>
        </section>
      </main>
    )
  }

  if (state !== 'ready' || !task) {
    return (
      <main className="job-detail-page">
        <button className="job-detail-back" type="button" onClick={goBack}>← Kembali</button>
        <section className="job-detail-empty">
          <i className="bi bi-search" aria-hidden="true"></i>
          <h2>{state === 'notfound' ? 'Tugas tidak ditemukan' : 'Tugas gagal dimuat'}</h2>
          <p>
            {state === 'notfound'
              ? 'Tugas mungkin sudah dihapus, diambil orang lain, atau tidak tersedia untukmu.'
              : errorMessage}
          </p>
          <Link to="/beranda/jelajahi">Jelajahi tugas lain</Link>
        </section>
      </main>
    )
  }

  const requester = task.requester || {}
  const runner = task.runner || null
  const trustScore = Number(requester.trust_score)
  const campusLabel = getCampusLabel(task.campus)
  const stepIndex = PROGRESS_STEPS.findIndex((step) => step.status === task.status)
  const showProgress = stepIndex >= 0
  const hasCoordinates = task.pickup_lat != null && task.pickup_lng != null
  const trackingActive = isLiveTrackingActive(task) && hasCoordinates
  const showLiveTracker = role === 'requester' && trackingActive
  const showSelfTracker = role === 'runner' && trackingActive
  const requesterName = requester.name || 'Pengguna Bantuin'
  const routeDistance = formatRouteDistance(task.route_distance_km)

  return (
    <main className="job-detail-page">
      <button className="job-detail-back" type="button" onClick={goBack}>← Kembali</button>

      <article className="job-detail-card">
        <div className="job-detail-user">
          <span className="job-detail-avatar" aria-hidden="true">
            {requester.avatar_url ? (
              <img className="post-avatar-image" src={requester.avatar_url} alt="" />
            ) : (
              (requester.name || '?').trim().charAt(0).toUpperCase()
            )}
          </span>
          <div>
            <span className="job-detail-creator-name">
              {requester.id ? (
                <Link className="fb-profile-link" to={`/pengguna/${requester.id}`}>{requesterName}</Link>
              ) : (
                requesterName
              )}
            </span>
            <span>{[requester.prodi, requester.fakultas].filter(Boolean).join(' · ') || 'Mahasiswa UNESA'}</span>
            {Number.isFinite(trustScore) && (
              <small>
                <i className="bi bi-shield-check" aria-hidden="true"></i> Skor kepercayaan {Math.round(trustScore)}
                {requester.completed_tasks_count > 0 && ` · ${requester.completed_tasks_count} tugas selesai`}
              </small>
            )}
          </div>
        </div>

        <div className="job-detail-tags">
          {campusLabel && <span className="task-campus-badge">Kampus {campusLabel}</span>}
          <span>{humanizeCategory(task.category)}</span>
          <span className={`urgency-label urgency-${task.urgency === 'high' ? 'urgent' : 'normal'}`}>
            {getUrgencyLabel(task.urgency)}
          </span>
          <span className={`job-detail-status task-status-${getStatusTone(task)}`}>
            {getStatusLabel(task)}
          </span>
          <span className={`task-pay-badge${isCashTask(task) ? ' is-cash' : ''}`}>
            {isCashTask(task) ? 'Cash' : 'Online'}
          </span>
        </div>

        {showProgress && (
          <section className="job-progress-timeline" aria-label="Progres tugas">
            <h2>Progres tugas</h2>
            <ol>
              {PROGRESS_STEPS.map((step, index) => (
                <li key={step.status} className={index <= stepIndex ? 'is-done' : ''}>
                  <span>{index < stepIndex ? '✓' : index + 1}</span>
                  <strong>{step.label}</strong>
                </li>
              ))}
            </ol>
          </section>
        )}

        <h1>{task.title}</h1>
        <p className="job-detail-description">{task.description}</p>

        <div className="job-detail-facts">
          {campusLabel && (
            <div>
              <i className="bi bi-building" aria-hidden="true" />
              <span><small>Kampus</small><strong>{campusLabel}</strong></span>
            </div>
          )}
          <div>
            <i className="bi bi-geo-alt" aria-hidden="true" />
            <span><small>Lokasi pengambilan</small><strong>{task.pickup_label || 'Belum ditentukan'}</strong></span>
          </div>
          {task.dropoff_label && (
            <div>
              <i className="bi bi-flag" aria-hidden="true" />
              <span><small>Lokasi tujuan</small><strong>{task.dropoff_label}</strong></span>
            </div>
          )}
          {routeDistance && (
            <div>
              <i className="bi bi-signpost-split" aria-hidden="true" />
              <span>
                <small>Jarak jemput → antar</small>
                <strong>{routeDistance}</strong>
              </span>
            </div>
          )}
          <div>
            <i className="bi bi-calendar3" aria-hidden="true" />
            <span><small>Batas waktu</small><strong>{task.deadline_at ? formatDateTime(task.deadline_at) : 'Fleksibel'}</strong></span>
          </div>
          <div>
            <i className="bi bi-cash" aria-hidden="true" />
            <span><small>Upah</small><strong>{formatRupiah(task.final_price)}</strong></span>
          </div>
          <div>
            <i className="bi bi-wallet2" aria-hidden="true" />
            <span><small>Pembayaran</small><strong>{isCashTask(task) ? 'Cash (tunai)' : 'Online (Midtrans)'}</strong></span>
          </div>
          {runner && (
            <div>
              <i className="bi bi-person-check" aria-hidden="true" />
              <span>
                <small>Pelaksana</small>
                <strong>
                  {runner.id ? (
                    <Link className="fb-profile-link" to={`/pengguna/${runner.id}`}>{runner.name}</Link>
                  ) : (
                    runner.name
                  )}
                </strong>
              </span>
            </div>
          )}
        </div>

        {hasCoordinates ? (
          showLiveTracker ? (
            <RunnerLiveTracker task={task} />
          ) : showSelfTracker ? (
            <RunnerSelfTracker task={task} />
          ) : (
            <section className="task-detail-map" aria-label="Peta lokasi tugas">
              <TaskLiveMap task={task} />
            </section>
          )
        ) : (
          <p className="task-detail-hint">Koordinat lokasi pengambilan belum tersedia.</p>
        )}

        <TaskPointsList task={task} role={role} />

        <TaskActionPanel
          task={task}
          onTaskChange={mergeTask}
          onEdit={onEditTask}
          onRemoved={() => navigate('/pekerjaan-saya', { replace: true })}
        />

        <TaskFeedbackPanel task={task} onTaskChange={mergeTask} />

        {role === 'viewer' && task.status !== 'pending' && (
          <p className="task-detail-hint">Tugas ini sudah tidak tersedia untuk diambil.</p>
        )}
      </article>
    </main>
  )
}

export default JobDetail