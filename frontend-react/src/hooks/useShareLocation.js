import { useEffect, useRef, useState } from 'react'
import { updateRunnerLocation } from '../services/locationApi'

const IDLE = { status: 'idle', lastSentAt: null, message: '', position: null }

function toFix(position) {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy,
    at: Date.now(),
  }
}

// Posisi baru (bukan cache browser) bila pemantauan GPS tidak memberi pembaruan.
function getFreshFix() {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toFix(position)),
      () => resolve(null),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
    )
  })
}

/**
 * Pelaksana membagikan posisinya selama `enabled`. GPS dipantau terus-menerus,
 * tetapi dikirim ke server hanya tiap `intervalMs`.
 * status: idle | starting | active | denied | unsupported | error
 */
export default function useShareLocation({ taskId, enabled, intervalMs = 10000 }) {
  const [state, setState] = useState(IDLE)
  const latestFix = useRef(null)
  const sending = useRef(false)

  useEffect(() => {
    if (!enabled) {
      setState((current) => (current.status === 'idle' ? current : IDLE))
      return undefined
    }

    if (!('geolocation' in navigator)) {
      setState({ ...IDLE, status: 'unsupported', message: 'Browser ini tidak mendukung lokasi.' })
      return undefined
    }

    let cancelled = false
    setState({ ...IDLE, status: 'starting' })

    async function send() {
      if (sending.current || cancelled) return
      sending.current = true

      try {
        let fix = latestFix.current

        if (!fix || Date.now() - fix.at > intervalMs * 1.5) {
          const fresh = await getFreshFix()
          if (fresh) {
            latestFix.current = fresh
            fix = fresh
          }
        }

        if (!fix || cancelled) return

        await updateRunnerLocation(taskId, fix)
        if (!cancelled) {
          setState({ status: 'active', lastSentAt: Date.now(), message: '', position: fix })
        }
      } catch (error) {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            status: 'error',
            message: error.message || 'Lokasi belum terkirim.',
          }))
        }
      } finally {
        sending.current = false
      }
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const isFirstFix = latestFix.current === null
        latestFix.current = toFix(position)
        if (isFirstFix) send()
      },
      (error) => {
        if (cancelled) return

        setState({
          ...IDLE,
          status: error.code === 1 ? 'denied' : 'error',
          message:
            error.code === 1
              ? 'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser.'
              : 'Lokasi belum dapat ditentukan. Pastikan GPS aktif.',
        })
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )

    const timer = window.setInterval(send, intervalMs)

    return () => {
      cancelled = true
      navigator.geolocation.clearWatch(watchId)
      window.clearInterval(timer)
      latestFix.current = null
    }
  }, [taskId, enabled, intervalMs])

  return state
}