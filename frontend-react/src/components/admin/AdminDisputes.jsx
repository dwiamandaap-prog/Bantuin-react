import { useState } from 'react'
import { Link } from 'react-router-dom'
import useAdminList from '../../hooks/useAdminList'
import { useToast } from '../../hooks/useToast'
import { getAdminDisputes, resolveAdminDispute } from '../../services/api'
import {
  DISPUTE_STATUS_LABELS,
  RESOLUTION_LABELS,
  evidenceHref,
  evidenceName,
  personName,
  resolutionText,
} from '../../utils/dispute'
import { PAYMENT_METHOD_LABELS, formatDateTime, formatRupiah } from '../../utils/taskView'
import AdminListState from './AdminListState'

const FILTERS = [
  { id: 'open', label: 'Terbuka' },
  { id: 'resolved', label: 'Selesai' },
  { id: '', label: 'Semua' },
]

function DisputeCard({ dispute, onResolved }) {
  const toast = useToast()
  const task = dispute.task || {}
  const payment = task.payment
  const isCash = task.payment_method === 'cash'
  const isOpen = dispute.status !== 'resolved'
  const evidence = dispute.evidence_urls || []

  // raised_by berupa objek {id, name} di respons admin; pihak lawan = peserta tugas lainnya.
  const raiserId = dispute.raised_by && typeof dispute.raised_by === 'object' ? dispute.raised_by.id : dispute.raised_by
  const counterName =
    Number(raiserId) === Number(task.requester_id) ? task.runner?.name : task.requester?.name

  const [resolution, setResolution] = useState('refund_requester')
  const [percent, setPercent] = useState('50')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const runnerPercent = Number(percent)

    if (resolution === 'split' && (!Number.isInteger(runnerPercent) || runnerPercent < 1 || runnerPercent > 99)) {
      toast.error('Persentase untuk pelaksana harus bilangan bulat 1 sampai 99.')
      return
    }

    const summary =
      resolution === 'split'
        ? `${runnerPercent}% ke pelaksana dan ${100 - runnerPercent}% ke wallet pemilik tugas`
        : RESOLUTION_LABELS[resolution].toLowerCase()

    if (!window.confirm(`Putuskan sengketa ini: ${summary}? Keputusan tidak dapat dibatalkan.`)) return

    setBusy(true)

    try {
      await resolveAdminDispute(dispute.id, resolution, {
        splitRunnerPercent: runnerPercent,
        notes: notes.trim(),
      })
      toast.success('Sengketa diselesaikan.')
      await onResolved()
    } catch (error) {
      toast.error(error.message || 'Sengketa gagal diselesaikan.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="admin-record">
      <div className="admin-record-head">
        <div>
          <strong>
            {task.id ? <Link to={`/pekerjaan/${task.id}`}>{task.title}</Link> : 'Tugas dihapus'}
          </strong>
          <p className="admin-meta">
            Diajukan oleh {personName(dispute.raised_by)} · {formatDateTime(dispute.created_at)}
            {' · '}
            {task.requester?.name || '-'} → {task.runner?.name || '-'}
          </p>
        </div>
        <span className={`admin-status admin-status-${isOpen ? 'review' : 'active'}`}>
          {DISPUTE_STATUS_LABELS[dispute.status] || dispute.status}
        </span>
      </div>

      <p className="admin-meta">
        {PAYMENT_METHOD_LABELS[task.payment_method] || task.payment_method} · Upah {formatRupiah(task.final_price)}
        {payment && ` · Dana: ${payment.status}`}
      </p>

      <p><strong>Versi {personName(dispute.raised_by)} (pengaju):</strong> {dispute.reason}</p>

      {dispute.counter_statement ? (
        <p>
          <strong>Versi {counterName || 'pihak lawan'} (tanggapan):</strong> {dispute.counter_statement}
          {dispute.counter_at && <span className="admin-meta"> · {formatDateTime(dispute.counter_at)}</span>}
        </p>
      ) : (
        <p className="admin-hint">
          {counterName || 'Pihak lawan'} belum menulis tanggapan.
          {isOpen && ' Pertimbangkan menunggu sebelum memutuskan.'}
        </p>
      )}

      {evidence.length > 0 && (
        <div className="admin-evidence" aria-label="Bukti sengketa">
          {evidence.map((url, index) => (
            <a href={evidenceHref(url)} target="_blank" rel="noreferrer" key={url}>
              <i className="bi bi-paperclip" aria-hidden="true"></i> {evidenceName(url, index)}
            </a>
          ))}
        </div>
      )}

      {!isOpen && (
        <p className="admin-hint">
          {resolutionText(dispute)}
          {dispute.resolution_notes && ` · Catatan: ${dispute.resolution_notes}`}
          {dispute.resolved_by && ` · Diputuskan oleh ${personName(dispute.resolved_by)}`}
          {dispute.resolved_at && ` pada ${formatDateTime(dispute.resolved_at)}`}
        </p>
      )}

      {isOpen && (
        <form onSubmit={handleSubmit}>
          {!isCash && payment?.status !== 'held' && (
            <p className="admin-hint">
              Dana tugas ini belum berstatus &ldquo;held&rdquo;. Periksa menu Pembayaran; server akan menolak
              keputusan bila dana ditahan tidak ditemukan.
            </p>
          )}

          <div className="admin-form-row">
            <label className="admin-field">
              Keputusan
              <select value={resolution} onChange={(event) => setResolution(event.target.value)} disabled={busy}>
                <option value="refund_requester">Kembalikan dana ke wallet pemilik tugas</option>
                <option value="release_runner">Teruskan dana ke pelaksana</option>
                {!isCash && <option value="split">Bagi dana (split)</option>}
              </select>
            </label>

            {resolution === 'split' && (
              <label className="admin-field">
                % untuk pelaksana
                <input
                  type="number"
                  min="1"
                  max="99"
                  step="1"
                  value={percent}
                  onChange={(event) => setPercent(event.target.value)}
                  disabled={busy}
                  required
                />
              </label>
            )}

            <label className="admin-field grow">
              Catatan keputusan
              <input
                value={notes}
                maxLength={1000}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Alasan keputusan (terlihat oleh kedua pihak)"
                disabled={busy}
              />
            </label>

            <button type="submit" className="admin-table-action" disabled={busy}>
              {busy ? 'Memproses...' : 'Putuskan'}
            </button>
          </div>

          {isCash && (
            <p className="admin-meta">Tugas cash tidak punya dana di sistem, jadi pembagian dana tidak tersedia.</p>
          )}
        </form>
      )}
    </article>
  )
}

function AdminDisputes() {
  const [filter, setFilter] = useState('open')
  const list = useAdminList(getAdminDisputes, 'disputes', { status: filter })

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-heading admin-reports-heading">
        <div>
          <h3>Sengketa Transaksi</h3>
          <p>{list.total} sengketa pada filter ini. Sengketa menahan pelepasan dana sampai diputuskan.</p>
        </div>

        <div className="admin-filter-tabs" aria-label="Filter sengketa">
          {FILTERS.map((item) => (
            <button
              type="button"
              className={filter === item.id ? 'active' : ''}
              aria-pressed={filter === item.id}
              key={item.id || 'all'}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <AdminListState list={list} emptyText="Tidak ada sengketa pada filter ini.">
        <div className="admin-record-list">
          {list.items.map((dispute) => (
            <DisputeCard dispute={dispute} onResolved={() => list.reload(true)} key={dispute.id} />
          ))}
        </div>
      </AdminListState>
    </section>
  )
}

export default AdminDisputes