import { Link } from 'react-router-dom'
import useTaskFeed from '../hooks/useTaskFeed'
import { getTasks } from '../services/api'
import { getPublicTasks } from '../services/taskApi'
import { formatRupiah, humanizeCategory } from '../utils/taskView'

const AUTH_PARAMS = { per_page: 5, exclude_mine: 1, sort_by: 'newest' }
const PUBLIC_PARAMS = {}

function RightSidebar({ publicMode = false, isAuthenticated = false, refreshKey = 0 }) {
  const useAuthenticatedFeed = isAuthenticated && !publicMode

  const { tasks } = useTaskFeed(
    useAuthenticatedFeed ? getTasks : getPublicTasks,
    useAuthenticatedFeed ? AUTH_PARAMS : PUBLIC_PARAMS,
    { refreshKey },
  )

  const recommendations = tasks.slice(0, 3)
  const explorePath = publicMode ? '/jelajahi' : '/beranda/jelajahi'

  return (
    <aside className="right-sidebar">
      <div className="right-sidebar-heading">
        <h3>Temukan Bantuan</h3>
        <p>Tugas terbuka yang bisa kamu ambil.</p>
      </div>

      {recommendations.length ? (
        <div className="recommendation-list">
          {recommendations.map((task) => (
            <Link
              className="recommendation-card"
              key={task.id}
              to={`/pekerjaan/${task.id}`}
            >
              <span className="recommendation-category">{humanizeCategory(task.category)}</span>
              <strong>{task.title}</strong>
              <span className="recommendation-location">
                <i className="bi bi-geo-alt"></i>
                {task.pickup_label || 'Lokasi belum diisi'}
              </span>
              <span className="recommendation-price">{formatRupiah(task.final_price)}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="recommendation-empty">
          Belum ada tugas terbuka yang bisa kamu ambil.
        </p>
      )}

      <Link className="recommendation-more" to={explorePath}>
        Lihat semua tugas
        <i className="bi bi-arrow-right"></i>
      </Link>
    </aside>
  )
}

export default RightSidebar