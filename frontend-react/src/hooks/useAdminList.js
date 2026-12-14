import { useCallback, useEffect, useRef, useState } from 'react'

// Memuat daftar berhalaman untuk panel admin.
// fetcher(params) harus mengembalikan { [itemsKey]: [...], pagination }.
// Filter diberikan lewat `params`; daftar dimuat ulang otomatis saat params berubah.
export default function useAdminList(fetcher, itemsKey, params = {}) {
  const paramsKey = JSON.stringify(params)
  const requestRef = useRef(0)

  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)

  // silent = true: muat ulang tanpa menampilkan layar "memuat" (setelah aksi admin).
  const load = useCallback(
    async (silent = false) => {
      const requestId = ++requestRef.current

      if (!silent) {
        setStatus('loading')
        setError('')
      }

      try {
        const result = await fetcher({ ...JSON.parse(paramsKey), page: 1 })
        if (requestId !== requestRef.current) return

        setItems(result[itemsKey])
        setPagination(result.pagination)
        setError('')
        setStatus('ready')
      } catch (loadError) {
        if (requestId !== requestRef.current) return

        setError(loadError.message || 'Data gagal dimuat.')
        setStatus('error')
      }
    },
    [fetcher, itemsKey, paramsKey],
  )

  useEffect(() => {
    load()
  }, [load])

  const hasMore = Boolean(pagination && pagination.currentPage < pagination.lastPage)

  const loadMore = useCallback(async () => {
    if (!pagination || pagination.currentPage >= pagination.lastPage) return

    setLoadingMore(true)

    try {
      const result = await fetcher({
        ...JSON.parse(paramsKey),
        page: pagination.currentPage + 1,
      })

      setItems((current) => [...current, ...result[itemsKey]])
      setPagination(result.pagination)
    } catch (moreError) {
      setError(moreError.message || 'Data tambahan gagal dimuat.')
    } finally {
      setLoadingMore(false)
    }
  }, [fetcher, itemsKey, pagination, paramsKey])

  const replaceItem = useCallback((itemId, patch) => {
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    )
  }, [])

  return {
    items,
    status,
    error,
    total: pagination?.total ?? items.length,
    hasMore,
    loadingMore,
    reload: load,
    loadMore,
    replaceItem,
  }
}