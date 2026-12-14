// Pembungkus status daftar admin: memuat, error, kosong, dan "muat lebih banyak".
function AdminListState({ list, emptyText = 'Belum ada data.', children }) {
  if (list.status === 'loading') {
    return <p className="admin-state" role="status">Memuat data...</p>
  }

  if (list.status === 'error') {
    return (
      <div className="admin-state" role="alert">
        <p>{list.error}</p>
        <button type="button" onClick={() => list.reload()}>Coba lagi</button>
      </div>
    )
  }

  if (list.items.length === 0) {
    return (
      <div className="admin-empty-state">
        <i className="bi bi-inbox"></i>
        <p>{emptyText}</p>
      </div>
    )
  }

  return (
    <>
      {children}

      {list.error && <p className="admin-state" role="alert">{list.error}</p>}

      {list.hasMore && (
        <div className="admin-more">
          <button type="button" onClick={list.loadMore} disabled={list.loadingMore}>
            {list.loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
          </button>
        </div>
      )}
    </>
  )
}

export default AdminListState