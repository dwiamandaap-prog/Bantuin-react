import http from './http'

// Daftar percakapan (halaman 1, maks 20) -> array
export async function getConversations() {
  const result = await http.get('/conversations')
  return Array.isArray(result.data?.data) ? result.data.data : []
}

// -> { conversation, messages }
export async function getConversation(conversationId) {
  const result = await http.get(`/conversations/${encodeURIComponent(conversationId)}`)
  return result.data
}

// Percakapan milik satu tugas. Melempar ApiError 404 bila belum ada.
export async function getConversationByTask(taskId) {
  const result = await http.get(`/tasks/${encodeURIComponent(taskId)}/conversation`)
  return result.data
}

// Kirim pesan teks dan/atau satu lampiran. -> pesan yang tersimpan
export async function sendMessage(conversationId, { body = '', file = null } = {}) {
  const formData = new FormData()
  if (body) formData.append('body', body)
  if (file) formData.append('attachment', file)

  const result = await http.post(
    `/conversations/${encodeURIComponent(conversationId)}/messages`,
    formData,
    { timeout: 120000 },
  )
  return result.data
}

// Lampiran dilindungi token, jadi diambil sebagai Blob (interceptor mengembalikan data).
export function fetchAttachmentBlob(downloadPath) {
  return http.get(downloadPath, { responseType: 'blob', timeout: 60000 })
}