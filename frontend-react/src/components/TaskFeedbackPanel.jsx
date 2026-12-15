import { useState } from 'react'
import { Link } from 'react-router-dom'
import ReportForm from './ReportForm'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import {
  addDisputeEvidence,
  createDispute,
  rateTask,
  reportTask,
  respondToDispute,
} from '../services/api'
import { formatDateTime, getTaskRole, isPaymentSecured } from '../utils/taskView'
import '../styles/task-feedback.css'

const MAX_FILES = 3
const MAX_FILE_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

function firstError(error) {
  const fieldMessage = Object.values(error?.errors || {}).flat()[0]
  return fieldMessage || error?.message || 'Terjadi kesalahan.'
}

function validateFiles(files) {
  if (files.length > MAX_FILES) return `Maksimal ${MAX_FILES} berkas.`
  if (files.some((file) => !ALLOWED_TYPES.includes(file.type))) return 'Hanya berkas JPG, PNG, atau PDF.'
  if (files.some((file) => file.size > MAX_FILE_SIZE)) return 'Ukuran tiap berkas maksimal 5 MB.'
  return ''
}

function renderStars(value) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0))
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

function StarPicker({ value, onChange, disabled }) {
  return (
    <div className="fb-stars" role="radiogroup" aria-label="Penilaian">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} bintang`}
          className={star <= value ? 'is-on' : ''}
          onClick={() => onChange(star)}
          disabled={disabled}
        >
          ★
        </button>
      ))}
    </div>
  )
}

function FilePicker({ files, onChange, disabled }) {
  const toast = useToast()

  function handleChange(event) {
    const picked = Array.from(event.target.files || [])
    const problem = validateFiles(picked)

    if (problem) {
      toast.error(problem)
      event.target.value = ''
      return
    }

    onChange(picked)
  }

  return (
    <div className="fb-field">
      <span>Bukti (opsional, maks. {MAX_FILES} berkas JPG/PNG/PDF, 5 MB)</span>
      <input
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.pdf"
        onChange={handleChange}
        disabled={disabled}
      />
      {files.length > 0 && (
        <ul className="fb-file-list">
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`}>{file.name}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Ulasan (setelah tugas selesai)
// ---------------------------------------------------------------------

function ReviewSection({ task, userId, counterpart, onTaskChange }) {
  const toast = useToast()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  const reviews = task.reviews || []
  const myReview = reviews.find((item) => Number(item.reviewer_id) === Number(userId))
  const theirReview = reviews.find((item) => Number(item.reviewer_id) !== Number(userId))

  async function handleSubmit(event) {
    event.preventDefault()

    if (rating < 1) {
      toast.error('Pilih jumlah bintang dulu.')
      return
    }

    setBusy(true)

    try {
      const result = await rateTask(task.id, rating, comment.trim())
      onTaskChange({ reviews: [...reviews, result.data] })
      toast.success('Ulasan terkirim. Terima kasih!')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="fb-section">
      <h2>Ulasan</h2>

      {myReview ? (
        <div className="fb-review">
          <small>Ulasanmu untuk {counterpart?.name || 'pengguna ini'}</small>
          <span className="fb-review-stars" aria-label={`${myReview.rating} dari 5 bintang`}>
            {renderStars(myReview.rating)}
          </span>
          {myReview.comment && <p>“{myReview.comment}”</p>}
        </div>
      ) : (
        <form className="fb-form" onSubmit={handleSubmit}>
          <p className="fb-hint">
            Bagaimana pengalamanmu dengan {counterpart?.name || 'pengguna ini'}? Ulasanmu memengaruhi skor
            kepercayaannya.
          </p>
          <StarPicker value={rating} onChange={setRating} disabled={busy} />
          <label className="fb-field">
            <span>Komentar (opsional)</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Tulis pengalamanmu..."
              disabled={busy}
            />
          </label>
          <div className="fb-actions">
            <button type="submit" className="fb-btn fb-btn-primary" disabled={busy || rating < 1}>
              {busy ? 'Mengirim...' : 'Kirim ulasan'}
            </button>
          </div>
        </form>
      )}

      {theirReview && (
        <div className="fb-review is-received">
          <small>Ulasan untukmu</small>
          <span className="fb-review-stars" aria-label={`${theirReview.rating} dari 5 bintang`}>
            {renderStars(theirReview.rating)}
          </span>
          {theirReview.comment && <p>“{theirReview.comment}”</p>}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------
// Sengketa
// ---------------------------------------------------------------------

const RESOLUTION_LABELS = {
  refund_requester: 'Dana dikembalikan ke wallet pemilik tugas.',
  release_runner: 'Dana diteruskan ke pelaksana.',
}

function describeResolution(dispute) {
  if (dispute.resolution === 'split') {
    const runnerPercent = Number(dispute.split_runner_percent) || 0
    return `Dana dibagi: pelaksana ${runnerPercent}%, pemilik tugas ${100 - runnerPercent}% (dikembalikan ke wallet).`
  }

  return RESOLUTION_LABELS[dispute.resolution] || 'Sengketa telah diputuskan admin.'
}

function DisputeSection({ task, userId, counterpart, canRaise, onTaskChange }) {
  const toast = useToast()
  const dispute = task.dispute
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [files, setFiles] = useState([])
  const [statement, setStatement] = useState(task.dispute?.counter_statement || '')
  const [busy, setBusy] = useState('')

  async function handleRaise(event) {
    event.preventDefault()

    if (reason.trim().length < 10) {
      toast.error('Jelaskan masalahnya minimal 10 karakter.')
      return
    }

    setBusy('raise')

    try {
      const result = await createDispute(task.id, reason.trim(), files)
      onTaskChange({ status: 'disputed', dispute: result.data })
      toast.success('Sengketa diajukan. Dana ditahan sampai admin memutuskan.')
      setOpen(false)
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setBusy('')
    }
  }

  async function handleAddEvidence(event) {
    event.preventDefault()

    if (files.length === 0) {
      toast.error('Pilih berkas bukti dulu.')
      return
    }

    setBusy('evidence')

    try {
      const result = await addDisputeEvidence(dispute.id, files)
      onTaskChange({ dispute: { ...dispute, ...result.data } })
      setFiles([])
      toast.success('Bukti ditambahkan.')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setBusy('')
    }
  }

  async function handleRespond(event) {
    event.preventDefault()

    if (statement.trim().length < 10) {
      toast.error('Tulis tanggapanmu minimal 10 karakter.')
      return
    }

    setBusy('respond')

    try {
      const result = await respondToDispute(dispute.id, statement.trim())
      onTaskChange({ dispute: { ...dispute, ...result.data } })
      toast.success('Tanggapanmu disimpan. Admin akan membacanya sebelum memutuskan.')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setBusy('')
    }
  }

  if (dispute) {
    const resolved = dispute.status === 'resolved'
    const urls = dispute.evidence_urls || []
    const isRaiser = Number(dispute.raised_by) === Number(userId)
    const counterName = counterpart?.name || 'pihak lain'
    const hasResponse = Boolean(dispute.counter_statement)

    return (
      <section className="fb-section">
        <h2>Sengketa</h2>
        <p className={`fb-banner ${resolved ? 'is-done' : 'is-warning'}`}>
          <i className={`bi ${resolved ? 'bi-check-circle' : 'bi-hourglass-split'}`} aria-hidden="true"></i>{' '}
          {resolved
            ? 'Sengketa sudah diputuskan admin.'
            : 'Sengketa sedang ditinjau admin. Dana tetap ditahan sampai ada keputusan.'}
        </p>

        <div className="fb-review">
          <small>{isRaiser ? 'Alasan sengketa yang kamu ajukan' : `Alasan sengketa dari ${counterName}`}</small>
          <p>{dispute.reason}</p>
        </div>

        {hasResponse && (
          <div className="fb-review is-received">
            <small>
              {isRaiser ? `Tanggapan dari ${counterName}` : 'Tanggapanmu'}
              {dispute.counter_at && ` · ${formatDateTime(dispute.counter_at)}`}
            </small>
            <p>{dispute.counter_statement}</p>
          </div>
        )}

        {!resolved && isRaiser && !hasResponse && (
          <p className="fb-hint">Menunggu {counterName} menuliskan tanggapannya. Kamu tetap bisa menambah bukti.</p>
        )}

        {urls.length > 0 && (
          <ul className="fb-evidence-list">
            {urls.map((url, index) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer">
                  <i className="bi bi-paperclip" aria-hidden="true"></i> Bukti {index + 1}
                </a>
              </li>
            ))}
          </ul>
        )}

        {resolved ? (
          <div className="fb-review is-received">
            <small>Keputusan admin · {formatDateTime(dispute.resolved_at)}</small>
            <p><strong>{describeResolution(dispute)}</strong></p>
            {dispute.resolution_notes && <p>{dispute.resolution_notes}</p>}
            <p className="fb-hint">
              Dana yang dikembalikan ke pemilik tugas masuk ke saldo Wallet dan bisa ditarik lewat menu Wallet.
            </p>
          </div>
        ) : (
          <>
            {!isRaiser && (
              <form className="fb-form" onSubmit={handleRespond}>
                <p className="fb-hint">
                  {hasResponse
                    ? 'Kamu bisa memperbarui tanggapanmu selama sengketa belum diputuskan.'
                    : `${counterName} mengajukan sengketa. Tuliskan versi ceritamu agar admin bisa menilai dengan adil.`}
                </p>
                <label className="fb-field">
                  <span>Tanggapanmu</span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={statement}
                    onChange={(event) => setStatement(event.target.value)}
                    placeholder="Ceritakan kejadian dari sudut pandangmu..."
                    disabled={busy !== ''}
                  />
                </label>
                <div className="fb-actions">
                  <button
                    type="submit"
                    className="fb-btn fb-btn-primary"
                    disabled={busy !== '' || statement.trim().length < 10}
                  >
                    {busy === 'respond' ? 'Menyimpan...' : hasResponse ? 'Perbarui tanggapan' : 'Kirim tanggapan'}
                  </button>
                </div>
              </form>
            )}

            <form className="fb-form" onSubmit={handleAddEvidence}>
              <FilePicker files={files} onChange={setFiles} disabled={busy !== ''} />
              <div className="fb-actions">
                <button type="submit" className="fb-btn fb-btn-secondary" disabled={busy !== '' || files.length === 0}>
                  {busy === 'evidence' ? 'Mengunggah...' : 'Tambah bukti'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    )
  }

  if (!canRaise) return null

  return (
    <section className="fb-section">
      <h2>Ada masalah dengan tugas ini?</h2>

      {open ? (
        <form className="fb-form" onSubmit={handleRaise}>
          <p className="fb-hint">
            Dana tetap ditahan sistem sampai admin memutuskan. Pengajuan sengketa tidak dapat dibatalkan.
            Pihak lain akan diberi kesempatan menuliskan versi ceritanya.
          </p>
          <label className="fb-field">
            <span>Jelaskan masalahnya</span>
            <textarea
              rows={4}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Contoh: barang tidak sampai padahal sudah ditandai selesai."
              disabled={busy !== ''}
            />
          </label>
          <FilePicker files={files} onChange={setFiles} disabled={busy !== ''} />
          <div className="fb-actions">
            <button type="submit" className="fb-btn fb-btn-danger" disabled={busy !== ''}>
              {busy === 'raise' ? 'Mengirim...' : 'Ajukan sengketa'}
            </button>
            <button type="button" className="fb-btn fb-btn-secondary" onClick={() => setOpen(false)} disabled={busy !== ''}>
              Batal
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="fb-hint">
            Kalau pekerjaan tidak berjalan semestinya, ajukan sengketa agar admin membantu menyelesaikannya.
          </p>
          <div className="fb-actions">
            <button type="button" className="fb-btn fb-btn-secondary" onClick={() => setOpen(true)}>
              Ajukan sengketa
            </button>
          </div>
        </>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------
// Laporan terhadap lawan transaksi
// ---------------------------------------------------------------------

function ReportSection({ task, counterpart }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(reason, description) {
    try {
      await reportTask(task.id, { reason, description })
      toast.success('Laporan terkirim. Admin akan meninjaunya.')
      setSent(true)
      setOpen(false)
    } catch (error) {
      toast.error(firstError(error))
      throw error
    }
  }

  return (
    <section className="fb-section fb-section-compact">
      {open ? (
        <ReportForm
          title={`Laporkan ${counterpart?.name || 'pengguna'}`}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        />
      ) : (
        <div className="fb-inline-row">
          <span className="fb-hint">
            {sent
              ? 'Laporanmu sudah dikirim dan sedang ditinjau admin.'
              : 'Ada perilaku yang tidak pantas atau mencurigakan?'}
          </span>
          {!sent && (
            <button type="button" className="fb-link-button" onClick={() => setOpen(true)}>
              <i className="bi bi-flag" aria-hidden="true"></i> Laporkan
            </button>
          )}
          {counterpart?.id && (
            <Link className="fb-link-button" to={`/pengguna/${counterpart.id}`}>
              Lihat profil
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------
// Panel utama
// ---------------------------------------------------------------------

function TaskFeedbackPanel({ task, onTaskChange }) {
  const { user } = useAuth()
  const role = getTaskRole(task, user?.id)

  if (!['requester', 'runner'].includes(role)) return null

  const counterpart = role === 'requester' ? task.runner : task.requester
  const canRaiseDispute =
    !task.dispute &&
    ['claimed', 'in_progress', 'delivered'].includes(task.status) &&
    isPaymentSecured(task)

  const showReview = task.status === 'confirmed' && Boolean(counterpart)
  const showDispute = Boolean(task.dispute) || canRaiseDispute
  const showReport = Boolean(counterpart)

  if (!showReview && !showDispute && !showReport) return null

  return (
    <div className="fb-panel">
      {showReview && (
        <ReviewSection
          task={task}
          userId={user?.id}
          counterpart={counterpart}
          onTaskChange={onTaskChange}
        />
      )}
      {showDispute && (
        <DisputeSection
          task={task}
          userId={user?.id}
          counterpart={counterpart}
          canRaise={canRaiseDispute}
          onTaskChange={onTaskChange}
        />
      )}
      {showReport && <ReportSection task={task} counterpart={counterpart} />}
    </div>
  )
}

export default TaskFeedbackPanel