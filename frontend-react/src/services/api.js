// Klien API terpusat BANTUIN (axios). Seluruh pemanggilan ke Laravel lewat sini.
import http, {
  API_BASE_URL,
  ApiError,
  UNAUTHORIZED_EVENT,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from './http'

export {
  API_BASE_URL,
  ApiError,
  UNAUTHORIZED_EVENT,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
}

// ---------- Helper ----------

// Buang parameter kosong agar tidak terkirim sebagai ?q=&category=
function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  )
}

// Paginator Laravel -> { items, pagination }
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

function id(value) {
  return encodeURIComponent(value)
}

function filesToFormData(files, field = 'evidence', extra = {}) {
  const formData = new FormData()
  Object.entries(extra).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, value)
  })
  files.forEach((file) => formData.append(`${field}[]`, file))
  return formData
}

// =====================================================================
// AUTENTIKASI
// =====================================================================

export async function login(email, password) {
  const result = await http.post('/auth/login', { email, password })

  const authData = result.data
  if (!authData?.user || !authData.token) {
    throw new Error('Respons login dari server tidak valid.')
  }

  setAuthToken(authData.token)
  return authData
}

// Login Google: idToken berasal dari Google Identity Services di FE.
export async function loginWithGoogle(idToken) {
  const result = await http.post('/auth/google', { id_token: idToken })

  const authData = result.data
  if (!authData?.user || !authData.token) {
    throw new Error('Respons login Google dari server tidak valid.')
  }

  setAuthToken(authData.token)
  return authData
}

export async function getCurrentUser() {
  const result = await http.get('/auth/me')

  if (!result.data) {
    throw new Error('Data sesi dari server tidak valid.')
  }

  return { user: result.data }
}

export async function logout() {
  try {
    return await http.post('/auth/logout')
  } finally {
    clearAuthToken()
  }
}

export function register(data) {
  return http.post('/auth/register', data)
}

// Publik (belum login): dipakai halaman "Cek Email Kampus".
export function resendVerificationEmail(email) {
  return http.post('/auth/resend-verification', { email })
}

// Sudah login tapi email belum terverifikasi (banner di aplikasi).
export function resendMyVerificationEmail() {
  return http.post('/auth/email/resend')
}

export function forgotPassword(email) {
  return http.post('/auth/forgot-password', { email })
}

export function resetPassword(data) {
  return http.post('/auth/reset-password', data)
}

// =====================================================================
// PROFIL
// =====================================================================

export async function getProfile() {
  const result = await http.get('/profile')
  return { user: result.data, message: result.message }
}

export async function updateProfile(data) {
  const result = await http.patch('/profile', data)
  return { user: result.data, message: result.message }
}

export async function updateProfilePhoto(file) {
  const formData = new FormData()
  formData.append('avatar', file)

  const result = await http.post('/profile/avatar', formData)
  return {
    user: {
      avatar_url: result.data.avatar_url,
      avatar_path: result.data.avatar_path,
    },
    message: result.message,
  }
}

// =====================================================================
// TUGAS
// =====================================================================

// params: q, category, urgency, min_price, max_price, lat, lng, radius_km,
//         sort_by (newest|price_asc|price_desc|nearest), page
export async function getTasks(params = {}) {
  const result = await http.get('/tasks', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { tasks: items, pagination }
}

// role: 'requester' | 'runner'; extra: { status, page }
export async function getMyTasks(role = 'requester', extra = {}) {
  const result = await http.get('/tasks/mine', {
    params: cleanParams({ role, ...extra }),
  })
  const { items, pagination } = toPage(result.data)
  return { tasks: items, pagination }
}

export async function getTask(taskId) {
  const result = await http.get(`/tasks/${id(taskId)}`)
  return { task: result.data, message: result.message }
}

// Respons BE: { task, price_suggestion_source }
export async function createTask(taskData) {
  const result = await http.post('/tasks', taskData)
  return { ...result.data, message: result.message }
}

export async function updateTask(taskId, taskData) {
  const result = await http.patch(`/tasks/${id(taskId)}`, taskData)
  return { task: result.data, message: result.message }
}

export function deleteTask(taskId) {
  return http.delete(`/tasks/${id(taskId)}`)
}

export async function claimTask(taskId) {
  const result = await http.post(`/tasks/${id(taskId)}/claim`)
  return { task: result.data, message: result.message }
}

export async function startTask(taskId) {
  const result = await http.post(`/tasks/${id(taskId)}/start`)
  return { task: result.data, message: result.message }
}

// coordinates: { lat, lng } -- dicek radius GPS oleh BE
export async function deliverTask(taskId, coordinates) {
  const result = await http.post(`/tasks/${id(taskId)}/deliver`, coordinates)
  return { task: result.data, message: result.message }
}

export async function confirmTaskComplete(taskId) {
  const result = await http.post(`/tasks/${id(taskId)}/confirm`)
  return { task: result.data, message: result.message }
}

export async function cancelTask(taskId) {
  const result = await http.post(`/tasks/${id(taskId)}/cancel`)
  return { task: result.data, message: result.message }
}

// =====================================================================
// ULASAN, LAPORAN, SENGKETA
// =====================================================================

export function rateTask(taskId, rating, comment = '') {
  return http.post(`/tasks/${id(taskId)}/reviews`, { rating, comment })
}

export async function getMyReviews(params = {}) {
  const result = await http.get('/reviews/mine', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { reviews: items, pagination }
}

export async function getUserReviews(userId, params = {}) {
  const result = await http.get(`/users/${id(userId)}/reviews`, {
    params: cleanParams(params),
  })
  const { items, pagination } = toPage(result.data)
  return { reviews: items, pagination }
}

// Laporan terhadap pengguna: { reported_user_id, task_id?, reason, description? }
export function createReport(data) {
  return http.post('/reports', data)
}

// Laporan terhadap tugas: { reason, description? }
export function reportTask(taskId, data) {
  return http.post(`/tasks/${id(taskId)}/reports`, data)
}

// files: array File (maks 3, jpg/png/pdf, 5MB). Tanpa file -> JSON biasa.
export function createDispute(taskId, reason, files = []) {
  const body = files.length
    ? filesToFormData(files, 'evidence', { reason })
    : { reason }
  return http.post(`/tasks/${id(taskId)}/disputes`, body)
}

export async function getMyDisputes(params = {}) {
  const result = await http.get('/disputes/mine', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { disputes: items, pagination }
}

export async function getDispute(disputeId) {
  const result = await http.get(`/disputes/${id(disputeId)}`)
  return { dispute: result.data, message: result.message }
}

export function addDisputeEvidence(disputeId, files) {
  return http.post(`/disputes/${id(disputeId)}/evidence`, filesToFormData(files))
}

export function respondToDispute(disputeId, statement) {
  return http.post(`/disputes/${id(disputeId)}/response`, { statement })
}

// =====================================================================
// CHAT & NOTIFIKASI
// =====================================================================

export async function getConversations(params = {}) {
  const result = await http.get('/conversations', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { conversations: items, pagination }
}

// Mengembalikan { conversation, messages } dan menandai pesan terbaca.
export async function getConversation(conversationId) {
  const result = await http.get(`/conversations/${id(conversationId)}`)
  return result.data
}

export async function sendConversationMessage(conversationId, body) {
  const result = await http.post(`/conversations/${id(conversationId)}/messages`, {
    body,
  })
  return { message: result.data, notice: result.message }
}

export async function getNotifications(params = {}) {
  const result = await http.get('/notifications', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { notifications: items, pagination }
}

export function markNotificationRead(notificationId) {
  return http.patch(`/notifications/${id(notificationId)}/read`)
}

export function markAllNotificationsRead() {
  return http.patch('/notifications/read-all')
}

// =====================================================================
// PEMBAYARAN, WALLET, TRANSAKSI
// =====================================================================

// Respons BE berisi data Snap (snap_token, dst).
export async function createPayment(taskId) {
  const result = await http.post(`/tasks/${id(taskId)}/payments`)
  return { ...result.data, message: result.message }
}

// Riwayat transaksi: { payments: {items, pagination}, withdrawals: {items, pagination} }
export async function getTransactions(params = {}) {
  const result = await http.get('/transactions', { params: cleanParams(params) })
  return {
    payments: toPage(result.data?.payments),
    withdrawals: toPage(result.data?.withdrawals),
  }
}

export function createWithdrawal(data) {
  return http.post('/payments/withdrawals', {
    amount: data.amount,
    destination_type: data.destinationType || 'bank',
    destination_account: data.destinationAccount,
  })
}

// CATATAN: endpoint GET /payments/withdrawals baru dibuat di Fase 4.
export async function getMyWithdrawals(params = {}) {
  const result = await http.get('/payments/withdrawals', {
    params: cleanParams(params),
  })
  const { items, pagination } = toPage(result.data)
  return { withdrawals: items, pagination }
}

// =====================================================================
// ADMIN
// =====================================================================

export function getAdminDashboard() {
  return http.get('/admin/dashboard')
}

export async function getAdminUsers(params = {}) {
  const result = await http.get('/admin/users', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { users: items, pagination }
}

export async function getAdminUser(userId) {
  const result = await http.get(`/admin/users/${id(userId)}`)
  return { user: result.data, message: result.message }
}

export function updateAdminUserStatus(userId, suspended) {
  const action = suspended ? 'suspend' : 'unsuspend'
  return http.post(`/admin/users/${id(userId)}/${action}`)
}

export async function getAdminTasks(params = {}) {
  const result = await http.get('/admin/tasks', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { tasks: items, pagination }
}

export async function getAdminReports(params = {}) {
  const result = await http.get('/admin/reports', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { reports: items, pagination }
}

// status: reviewed | resolved | dismissed
export function resolveAdminReport(reportId, status = 'resolved', adminNotes = '') {
  return http.patch(`/admin/reports/${id(reportId)}`, {
    status,
    admin_notes: adminNotes,
  })
}

export async function getAdminWithdrawals(params = {}) {
  const result = await http.get('/admin/withdrawals', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { withdrawals: items, pagination }
}

// action: approve | reject
export function processAdminWithdrawal(withdrawalId, action, adminNotes = '') {
  return http.patch(`/admin/withdrawals/${id(withdrawalId)}/process`, {
    action,
    admin_notes: adminNotes,
  })
}

export async function getAdminPayments(params = {}) {
  const result = await http.get('/admin/payments', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { payments: items, pagination }
}

export function releasePayment(paymentId) {
  return http.post(`/admin/payments/${id(paymentId)}/release`)
}

export function refundPayment(paymentId) {
  return http.post(`/admin/payments/${id(paymentId)}/refund`)
}

export async function getAdminAuditLogs(params = {}) {
  const result = await http.get('/admin/audit-logs', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { logs: items, pagination }
}

// status: open | resolved (kosong = semua sengketa)
export async function getAdminDisputes(params = {}) {
  const result = await http.get('/admin/disputes', { params: cleanParams(params) })
  const { items, pagination } = toPage(result.data)
  return { disputes: items, pagination }
}

// resolution: refund_requester | release_runner | split
// options: { splitRunnerPercent (wajib untuk split, 1-99), notes }
export function resolveAdminDispute(disputeId, resolution, options = {}) {
  const body = {
    resolution,
    resolution_notes: options.notes || '',
  }

  if (resolution === 'split') {
    body.split_runner_percent = Number(options.splitRunnerPercent)
  }

  return http.patch(`/admin/disputes/${id(disputeId)}/resolve`, body)
}
