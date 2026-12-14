import { API_BASE_URL } from '../services/api'

export const DISPUTE_STATUS_LABELS = {
  open: 'Menunggu keputusan admin',
  resolved: 'Selesai',
}

export const RESOLUTION_LABELS = {
  refund_requester: 'Dana dikembalikan ke pemilik tugas',
  release_runner: 'Dana diteruskan ke pelaksana',
  split: 'Dana dibagi',
}

// Nama pihak: BE kadang mengirim objek {id, name} (relasi dimuat), kadang hanya id.
export function personName(value) {
  if (value && typeof value === 'object') return value.name || `Pengguna #${value.id}`
  return value ? `Pengguna #${value}` : '-'
}

export function resolutionText(dispute) {
  if (!dispute?.resolution) return ''

  if (dispute.resolution === 'split') {
    const runner = Number(dispute.split_runner_percent)
    return Number.isFinite(runner)
      ? `Dana dibagi: ${runner}% ke pelaksana, ${100 - runner}% ke pemilik tugas`
      : RESOLUTION_LABELS.split
  }

  return RESOLUTION_LABELS[dispute.resolution] || dispute.resolution
}

// URL bukti dari BE bisa relatif (/storage/...) atau absolut.
export function evidenceHref(url) {
  if (!url) return '#'
  if (/^https?:\/\//i.test(url)) return url
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

export function evidenceName(url, index) {
  try {
    return decodeURIComponent(String(url).split('/').pop() || `Bukti ${index + 1}`)
  } catch {
    return `Bukti ${index + 1}`
  }
}