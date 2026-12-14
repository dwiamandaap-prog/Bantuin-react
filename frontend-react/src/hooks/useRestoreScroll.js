import { useLayoutEffect, useRef } from 'react'

// Mengembalikan posisi scroll daftar setelah user kembali dari halaman detail.
// Dipanggil dengan `ready` = true setelah data daftar tampil.
export default function useRestoreScroll(ready) {
  const restored = useRef(false)

  useLayoutEffect(() => {
    if (!ready || restored.current) return

    restored.current = true

    try {
      const saved = window.sessionStorage.getItem('bantuin-list-return')
      if (!saved) return

      const { path, scrollY } = JSON.parse(saved)
      if (path !== window.location.pathname) return

      window.sessionStorage.removeItem('bantuin-list-return')
      window.requestAnimationFrame(() => window.scrollTo(0, Number(scrollY) || 0))
    } catch (error) {
      console.error('Tidak dapat memulihkan posisi daftar.', error)
    }
  }, [ready])
}