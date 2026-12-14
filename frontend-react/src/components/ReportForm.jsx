import { useState } from 'react'
import { USER_REPORT_REASONS } from '../utils/reportReasons'
import '../styles/task-feedback.css'

/**
 * Formulir laporan yang dipakai ulang (detail tugas & profil publik).
 * onSubmit(reason, description) harus melempar error bila gagal;
 * induk yang menutup formulir saat berhasil.
 */
function ReportForm({
  reasons = USER_REPORT_REASONS,
  title = 'Laporkan pengguna',
  hint = 'Laporan ditinjau admin. Jelaskan singkat apa yang terjadi.',
  onSubmit,
  onCancel,
}) {
  const [reason, setReason] = useState(reasons[0])
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)

    try {
      await onSubmit(reason, description.trim())
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="fb-form" onSubmit={handleSubmit}>
      <strong>{title}</strong>
      <p className="fb-hint">{hint}</p>

      {reasons.length > 1 && (
        <label className="fb-field">
          <span>Alasan</span>
          <select value={reason} onChange={(event) => setReason(event.target.value)} disabled={busy}>
            {reasons.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      )}

      <label className="fb-field">
        <span>Keterangan (opsional)</span>
        <textarea
          rows={3}
          maxLength={1000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Ceritakan kejadiannya..."
          disabled={busy}
        />
      </label>

      <div className="fb-actions">
        <button type="submit" className="fb-btn fb-btn-danger" disabled={busy}>
          {busy ? 'Mengirim...' : 'Kirim laporan'}
        </button>
        <button type="button" className="fb-btn fb-btn-secondary" onClick={onCancel} disabled={busy}>
          Batal
        </button>
      </div>
    </form>
  )
}

export default ReportForm