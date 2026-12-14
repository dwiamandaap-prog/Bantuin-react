import { useEffect, useRef } from 'react'

/**
 * Memanggil `callback` secara berkala (polling), hanya saat tab terlihat, dan
 * langsung sekali lagi ketika tab kembali aktif.
 */
export default function useAutoRefresh(callback, { intervalMs = 8000, enabled = true } = {}) {
  const saved = useRef(callback)

  useEffect(() => {
    saved.current = callback
  }, [callback])

  useEffect(() => {
    if (!enabled) return undefined

    const run = () => {
      if (!document.hidden) saved.current?.()
    }

    const timer = window.setInterval(run, intervalMs)
    document.addEventListener('visibilitychange', run)
    window.addEventListener('focus', run)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', run)
      window.removeEventListener('focus', run)
    }
  }, [enabled, intervalMs])
}