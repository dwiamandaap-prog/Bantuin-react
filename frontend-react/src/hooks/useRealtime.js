import { useContext } from 'react'
import { RealtimeContext } from '../context/RealtimeContext'

export function useRealtime() {
  const context = useContext(RealtimeContext)

  if (!context) {
    throw new Error('useRealtime harus dipakai di dalam <RealtimeProvider>.')
  }

  return context
}