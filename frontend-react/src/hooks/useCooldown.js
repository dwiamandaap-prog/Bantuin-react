import { useCallback, useEffect, useState } from 'react'

// Hitung mundur sederhana untuk tombol "kirim ulang" (BE membatasi 3x/menit).
export default function useCooldown() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (seconds <= 0) return undefined

    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  const start = useCallback((total = 60) => setSeconds(total), [])

  return [seconds, start]
}