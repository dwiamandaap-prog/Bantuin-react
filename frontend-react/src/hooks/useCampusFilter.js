import { useCallback, useState } from 'react'
import { getSavedCampus, saveCampus } from '../utils/campus'

// Filter kampus yang dibagi antar halaman (Beranda, Jelajahi, beranda tamu).
export default function useCampusFilter() {
  const [campus, setCampusState] = useState(getSavedCampus)

  const setCampus = useCallback((value) => {
    setCampusState(value)
    saveCampus(value)
  }, [])

  return [campus, setCampus]
}