const CHAT_APPLICATION_STATUSES = new Set([
  'accepted',
  'awaiting_confirmation',
  'completed',
])

const CHAT_JOB_STATUSES = new Set([
  'payment_pending',
  'in_progress',
  'awaiting_confirmation',
  'completed',
])

export function isChatAvailable(application, job, currentUserId) {
  return Boolean(
    application &&
      job &&
      CHAT_APPLICATION_STATUSES.has(application.status) &&
      CHAT_JOB_STATUSES.has(job.status) &&
      [job.ownerId, application.applicantId].includes(currentUserId),
  )
}
