import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * @param fetcher  fungsi (params) => Promise<{ tasks, pagination }>
 *                 harus stabil (fungsi modul), bukan fungsi baru tiap render
 * @param params   parameter query (objek sederhana)
 * @param options  { enabled, debounceMs, refreshKey }
 */
export default function useTaskFeed(
  fetcher,
  params = {},
  { enabled = true, debounceMs = 0, refreshKey = 0 } = {},
) {
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const latestRequest = useRef(0)
  const paramsKey = JSON.stringify(params)

  const load = useCallback(
    async (page, append, silent = false) => {
      const requestId = ++latestRequest.current

      if (append) setLoadingMore(true)
      else if (!silent) setStatus('loading')

      try {
        const result = await fetcher({ ...JSON.parse(paramsKey), page })

        // Abaikan respons usang (user keburu mengganti filter)
        if (requestId !== latestRequest.current) return

        setTasks((current) => {
          if (!append) return result.tasks

          const known = new Set(current.map((task) => task.id))
          return [...current, ...result.tasks.filter((task) => !known.has(task.id))]
        })
        setPagination(result.pagination)
        setError('')
        setStatus('ready')
      } catch (requestError) {
        if (requestId !== latestRequest.current) return

        // Pembaruan senyap yang gagal tidak boleh mengganggu tampilan.
        if (!silent) {
          setError(requestError.message || 'Daftar tugas gagal dimuat.')
          if (!append) setStatus('error')
        }
      } finally {
        if (requestId === latestRequest.current) setLoadingMore(false)
      }
    },
    [fetcher, paramsKey],
  )

  useEffect(() => {
    if (!enabled) return undefined

    const timer = window.setTimeout(() => load(1, false), debounceMs)
    return () => window.clearTimeout(timer)
  }, [enabled, load, debounceMs, refreshKey])

  const hasMore = Boolean(pagination && pagination.currentPage < pagination.lastPage)

  const loadMore = useCallback(() => {
    if (hasMore && !loadingMore && pagination) {
      load(pagination.currentPage + 1, true)
    }
  }, [hasMore, loadingMore, pagination, load])

  const reload = useCallback(() => load(1, false), [load])

  // Pembaruan senyap: dilewati bila user sudah memuat halaman lebih dari satu
  // (supaya daftar yang sedang ia telusuri tidak tiba-tiba menyusut).
  const refresh = useCallback(() => {
    if (pagination && pagination.currentPage > 1) return
    load(1, false, true)
  }, [pagination, load])

  return {
    tasks,
    pagination,
    status,
    error,
    loadingMore,
    hasMore,
    loadMore,
    reload,
    refresh,
  }
}