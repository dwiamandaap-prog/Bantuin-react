import TaskCard from '../TaskCard'

function JobPostList({
  tasks,
  status = 'ready',
  error = '',
  onRetry,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  currentUserId,
  isPublicPreview = false,
  showRole = false,
  emptyTitle = 'Belum ada tugas',
  emptyDescription = 'Belum ada tugas yang cocok saat ini.',
}) {
  if (status === 'loading' && tasks.length === 0) {
    return (
      <div className="empty-feed" role="status">
        <i className="bi bi-hourglass-split"></i>
        <h4>Memuat tugas...</h4>
      </div>
    )
  }

  if (status === 'error' && tasks.length === 0) {
    return (
      <div className="empty-feed" role="alert">
        <i className="bi bi-wifi-off"></i>
        <h4>Tugas gagal dimuat</h4>
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="feed-retry-button" onClick={onRetry}>
            Coba lagi
          </button>
        )}
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="empty-feed">
        <i className="bi bi-inbox"></i>
        <h4>{emptyTitle}</h4>
        <p>{emptyDescription}</p>
      </div>
    )
  }

  return (
    <>
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          currentUserId={currentUserId}
          isPublicPreview={isPublicPreview}
          showRole={showRole}
        />
      ))}

      {error && <p className="feed-inline-error" role="alert">{error}</p>}

      {hasMore && (
        <button
          type="button"
          className="feed-load-more"
          onClick={onLoadMore}
          disabled={loadingMore}
        >
          {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
        </button>
      )}
    </>
  )
}

export default JobPostList