import { useEffect, useState } from 'react'
import { getTaskOptions } from '../services/taskApi'
import { FALLBACK_CAMPUSES } from '../utils/campus'

const FALLBACK = {
  categories: [],
  campuses: FALLBACK_CAMPUSES,
  cash: { enabled: true, max_price: 100000, min_requester_trust_score: 40 },
  unpaid_claim_timeout_minutes: 30,
}

// Cache tingkat modul: opsi hanya diambil sekali per sesi aplikasi.
let cachedOptions = null
let inflight = null

export default function useTaskOptions() {
  const [options, setOptions] = useState(cachedOptions ?? FALLBACK)
  const [loaded, setLoaded] = useState(Boolean(cachedOptions))

  useEffect(() => {
    if (cachedOptions) return undefined

    let active = true

    inflight ??= getTaskOptions()
      .then((data) => {
        cachedOptions = data
        return data
      })
      .catch((error) => {
        console.error('Opsi tugas gagal dimuat:', error)
        inflight = null
        return null
      })

    inflight.then((data) => {
      if (active && data) {
        setOptions(data)
        setLoaded(true)
      }
    })

    return () => {
      active = false
    }
  }, [])

  return { ...options, loaded }
}