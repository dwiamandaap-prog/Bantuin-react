import { useToast } from '../hooks/useToast'
import { formatCoords, osmLink, toPoint } from '../utils/geo'
import '../styles/task-map.css'

function PointRow({ letter, color, title, label, point }) {
  const toast = useToast()

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${point[0]}, ${point[1]}`)
      toast.success('Koordinat disalin.')
    } catch {
      toast.error('Koordinat tidak dapat disalin otomatis.')
    }
  }

  return (
    <div className="task-point">
      <span className="task-point-letter" style={{ background: color }} aria-hidden="true">{letter}</span>

      <div className="task-point-copy">
        <small>{title}</small>
        <strong>{label || 'Tanpa nama'}</strong>
        <code>{formatCoords(point)}</code>
      </div>

      <div className="task-point-actions">
        <button type="button" onClick={copy} aria-label={`Salin koordinat ${title}`} title="Salin koordinat">
          <i className="bi bi-clipboard" aria-hidden="true"></i>
        </button>
        <a href={osmLink(point)} target="_blank" rel="noreferrer" aria-label={`Buka ${title} di peta`} title="Buka di peta">
          <i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
        </a>
      </div>
    </div>
  )
}

// Daftar titik lokasi lengkap dengan koordinat (untuk pengguna yang login).
function TaskPointsList({ task, role }) {
  const pickup = toPoint(task.pickup_lat, task.pickup_lng)
  const dropoff = toPoint(task.dropoff_lat, task.dropoff_lng)
  const dropoffMissing = Boolean(task.dropoff_label) && !dropoff

  if (!pickup && !dropoff && !dropoffMissing) return null

  return (
    <section className="task-points" aria-label="Titik lokasi tugas">
      {pickup && (
        <PointRow letter="A" color="#245b43" title="Titik pengambilan" label={task.pickup_label} point={pickup} />
      )}

      {dropoff && (
        <PointRow letter="B" color="#e69a42" title="Titik tujuan / pengantaran" label={task.dropoff_label} point={dropoff} />
      )}

      {dropoffMissing && (
        <p className="task-point-missing">
          Tujuan &ldquo;{task.dropoff_label}&rdquo; belum ditandai di peta oleh pemilik tugas, jadi koordinat
          pengantaran belum diketahui.
          {role === 'requester' && task.status === 'pending' && ' Edit tugas ini lalu tandai titik tujuan di peta.'}
          {role === 'viewer' && ' Tanyakan titik pastinya kepada pemilik tugas sebelum mengambil.'}
        </p>
      )}
    </section>
  )
}

export default TaskPointsList