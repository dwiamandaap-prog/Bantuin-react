const STORAGE_KEY = 'bantuin-campus'

// Cadangan bila /task-options belum termuat. Sumber utama tetap BE (config/bantuin.php).
export const FALLBACK_CAMPUSES = [
  { value: 'ketintang', label: 'Ketintang' },
  { value: 'lidah_wetan', label: 'Lidah Wetan' },
  { value: 'magetan', label: 'Magetan' },
]

export function getCampusLabel(value, campuses = FALLBACK_CAMPUSES) {
  return campuses.find((campus) => campus.value === value)?.label ?? ''
}

// Pilihan kampus terakhir diingat di perangkat ini ('' = semua kampus).
export function getSavedCampus() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) || ''
    return FALLBACK_CAMPUSES.some((campus) => campus.value === saved) ? saved : ''
  } catch {
    return ''
  }
}

export function saveCampus(value) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, value)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Tidak dapat menyimpan pilihan kampus.', error)
  }
}