import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProfileLayout from '../components/ProfileLayout'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { addDisputeEvidence, getMyDisputes, respondToDispute } from '../services/api'
import {
  DISPUTE_STATUS_LABELS,
  evidenceHref,
  evidenceName,
  resolutionText,
} from '../utils/dispute'
import { formatDateTime } from '../utils/taskView'
import '../styles/records.css'

const MAX_FILES_PER_UPLOAD = 3
const MAX_FILES_TOTAL = 10
const MAX_FILE_BYTES = 5 * 1024 * 1024

function firstError(error) {
  const fieldMessage = Object.values(error?.errors || {}).flat()[0]
  return fieldMessage || error?.message || 'Terjadi kesalahan.'
}

function DisputeItem({ dispute, userId, onUpdated }) {
  const toast = useToast()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [inputKey, setInputKey] = useState(0)
  const [statement, setStatement] = useState(dispute.counter_statement || '')
  const [responding, setResponding] = useState(false)

  const isOpen = dispute.status !== 'resolved'
  const evidence = dispute.evidence_urls || []
  const task = dispute.task
  const isRaiser = Number(dispute.raised_by) === Number(userId)
  const hasResponse = Boolean(dispute.counter_statement)

  function handleFiles(event) {
    const selected = Array.from(event.target.files || [])

    if (selected.length > MAX_FILES_PER_UPLOAD) {
      toast.error(`Maksimal ${MAX_FILES_PER_UPLOAD} berkas per unggahan.`)
      setInputKey((key) => key + 1)
      return
    }

    if (selected.some((file) => file.size > MAX_FILE_BYTES)) {
      toast.error('Ukuran tiap berkas maksimal 5 MB.')
      setInputKey((key) => key + 1)
      return
    }

    if (evidence.length + selected.length > MAX_FILES_TOTAL) {
      toast.error(`Total bukti maksimal ${MAX_FILES_TOTAL} berkas.`)
      setInputKey((key) => key + 1)
      return
    }

    setFiles(selected)
  }

  async function handleUpload() {
    if (files.length === 0) return

    setUploading(true)

    try {
      const result = await addDisputeEvidence(dispute.id, files)
      onUpdated(dispute.id, result.data)
      setFiles([])
      setInputKey((key) => key + 1)
      toast.success('Bukti berhasil ditambahkan.')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setUploading(false)
    }
  }

  async function handleRespond(event) {
    event.preventDefault()

    if (statement.trim().length < 10) {
      toast.error('Tulis tanggapanmu minimal 10 karakter.')
      return
    }

    setResponding(true)

    try {
      const result = await respondToDispute(dispute.id, statement.trim())
      onUpdated(dispute.id, result.data)
      toast.success('Tanggapanmu disimpan. Admin akan membacanya sebelum memutuskan.')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setResponding(false)
    }
  }

  return (
    <article className="rec-card">
      <div className="rec-head">
        <div>
          {task ? <Link to={`/pekerjaan/${task.id}`}>{task.title}</Link> : <strong>Tugas dihapus</strong>}
          <p className="rec-meta">
            {isRaiser ? 'Diajukan olehmu' : 'Diajukan oleh pihak lawan'} · {formatDateTime(dispute.created_at)}
          </p>
        </div>
        <span className={`rec-badge ${isOpen ? 'is-open' : 'is-done'}`}>
          {DISPUTE_STATUS_LABELS[dispute.status] || dispute.status}
        </span>
      </div>

      <p>
        <strong>{isRaiser ? 'Alasanmu:' : 'Alasan pihak lawan:'}</strong> {dispute.reason}
      </p>

      {hasResponse && (
        <p className="rec-note">
          <strong>{isRaiser ? 'Tanggapan pihak lawan' : 'Tanggapanmu'}</strong>
          {dispute.counter_at && <span className="rec-meta"> · {formatDateTime(dispute.counter_at)}</span>}
          <br />
          {dispute.counter_statement}
        </p>
      )}

      {isOpen && isRaiser && !hasResponse && (
        <p className="rec-meta">Menunggu pihak lawan menuliskan tanggapannya.</p>
      )}

      {evidence.length > 0 && (
        <div className="rec-evidence" aria-label="Bukti sengketa">
          {evidence.map((url, index) => (
            <a href={evidenceHref(url)} target="_blank" rel="noreferrer" key={url}>
              <i className="bi bi-paperclip" aria-hidden="true"></i> {evidenceName(url, index)}
            </a>
          ))}
        </div>
      )}

      {!isOpen && (
        <p className="rec-note">
          <strong>Keputusan admin:</strong> {resolutionText(dispute)}
          {dispute.resolution_notes && <><br />Catatan: {dispute.resolution_notes}</>}
          {dispute.resolved_at && <><br /><span className="rec-meta">Diputuskan {formatDateTime(dispute.resolved_at)}</span></>}
        </p>
      )}

      {isOpen && !isRaiser && (
        <form className="rec-respond" onSubmit={handleRespond}>
          <p className="rec-meta">
            {hasResponse
              ? 'Kamu bisa memperbarui tanggapanmu selama sengketa belum diputuskan.'
              : 'Tuliskan versi ceritamu agar admin bisa menilai dengan adil.'}
          </p>
          <textarea
            rows={4}
            maxLength={1000}
            value={statement}
            onChange={(event) => setStatement(event.target.value)}
            placeholder="Ceritakan kejadian dari sudut pandangmu..."
            disabled={responding}
            aria-label="Tanggapanmu"
          />
          <div>
            <button
              type="submit"
              className="rec-btn"
              disabled={responding || statement.trim().length < 10}
            >
              {responding ? 'Menyimpan...' : hasResponse ? 'Perbarui tanggapan' : 'Kirim tanggapan'}
            </button>
          </div>
        </form>
      )}

      {isOpen && (
        <div className="rec-upload">
          <input
            key={inputKey}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            multiple
            onChange={handleFiles}
            disabled={uploading || evidence.length >= MAX_FILES_TOTAL}
            aria-label="Tambah bukti (JPG, PNG, atau PDF, maks 5 MB)"
          />
          <button
            type="button"
            className="rec-btn"
            onClick={handleUpload}
            disabled={uploading || files.length === 0}
          >
            {uploading ? 'Mengunggah...' : 'Tambah bukti'}
          </button>
          <small className="rec-meta">JPG, PNG, atau PDF · maks 5 MB · total {MAX_FILES_TOTAL} berkas</small>
        </div>
      )}
    </article>
  )
}

function MyDisputes() {
  const { user, profile } = useAuth()
  const toast = useToast()

  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)

  const load = useCallback(async () => {
    setState('loading')

    try {
      const result = await getMyDisputes()
      setItems(result.disputes)
      setPagination(result.pagination)
      setState('ready')
    } catch (error) {
      setErrorMessage(error.message)
      setState('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function loadMore() {
    if (!pagination) return

    setLoadingMore(true)

    try {
      const result = await getMyDisputes({ page: pagination.currentPage + 1 })
      setItems((current) => [...current, ...result.disputes])
      setPagination(result.pagination)
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setLoadingMore(false)
    }
  }

  function handleUpdated(disputeId, fresh) {
    setItems((current) =>
      current.map((item) => (item.id === disputeId ? { ...item, ...fresh, task: item.task } : item)),
    )
  }

  const hasMore = Boolean(pagination && pagination.currentPage < pagination.lastPage)

  return (
    <ProfileLayout user={user} profile={profile} pageTitle="Sengketa Saya" activeSection="disputes">
      <div className="profile-information-header">
        <div>
          <h3>Sengketa Saya</h3>
          <p>
            Pantau sengketa tugasmu, tuliskan tanggapan bila pihak lain mengajukan sengketa, dan tambahkan
            bukti selagi admin belum memutuskan.
          </p>
        </div>
      </div>

      {state === 'loading' && <p className="rec-empty" role="status">Memuat sengketa...</p>}

      {state === 'error' && (
        <div className="rec-empty" role="alert">
          <p>{errorMessage}</p>
          <button type="button" className="rec-btn" onClick={load}>Coba lagi</button>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <p className="rec-empty">
          Kamu belum punya sengketa. Sengketa bisa diajukan dari halaman detail tugas yang sedang berjalan.
        </p>
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="rec-list">
          {items.map((dispute) => (
            <DisputeItem
              dispute={dispute}
              userId={user?.id}
              onUpdated={handleUpdated}
              key={dispute.id}
            />
          ))}
        </div>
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

export default MyDisputes