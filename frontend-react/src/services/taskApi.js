import http from './http'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  )
}

function toPage(page) {
  return {
    items: Array.isArray(page?.data) ? page.data : [],
    pagination: page
      ? {
          currentPage: page.current_page,
          lastPage: page.last_page,
          perPage: page.per_page,
          total: page.total,
        }
      : null,
  }
}

// { categories: [slug], categories_source, cash: {enabled, max_price, min_requester_trust_score}, unpaid_claim_timeout_minutes }
export async function getTaskOptions() {
  const result = await http.get('/task-options')
  return result.data
}

// Beranda tamu: tanpa token, tanpa koordinat.
export async function getPublicTasks(params = {}) {
  const result = await http.get('/public/tasks', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { tasks: items, pagination }
}

export async function getPublicTask(taskId) {
  const result = await http.get(`/public/tasks/${encodeURIComponent(taskId)}`)
  return result.data
}

// Pratinjau kategori ML + saran harga sebelum tugas dipublikasikan.
// -> { category, category_source, urgency, suggested_price, price_source }
export async function previewTask(payload) {
  const result = await http.post('/tasks/preview', payload)
  return result.data
}

// Pelaksana melepas klaim (selagi belum dibayar / belum dimulai)
export async function unclaimTask(taskId) {
  const result = await http.post(`/tasks/${encodeURIComponent(taskId)}/unclaim`)
  return { task: result.data, message: result.message }
}

// Minta server memeriksa status bayar ke Midtrans (setelah jendela Snap ditutup)
export async function syncTaskPayment(taskId) {
  const result = await http.post(`/tasks/${encodeURIComponent(taskId)}/payments/sync`)
  return { task: result.data, message: result.message }
}