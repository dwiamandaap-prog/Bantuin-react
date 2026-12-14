import { Link } from 'react-router-dom'
import '../styles/tasks.css'

function ComingSoon({ title, description, backTo = '/beranda', backLabel = 'Kembali ke Beranda' }) {
  return (
    <div className="feed">
      <header className="feed-header">
        <div>
          <h2>{title}</h2>
        </div>
      </header>

      <div className="empty-feed" role="status">
        <i className="bi bi-tools"></i>
        <h4>Segera hadir</h4>
        <p>{description}</p>
        <Link className="feed-retry-button" to={backTo}>{backLabel}</Link>
      </div>
    </div>
  )
}

export default ComingSoon