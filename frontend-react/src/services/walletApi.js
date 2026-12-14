import http from './http'

// GET /wallet -> { balance, pending_withdrawals, total_earned,
//   completed_tasks_count, min_withdrawal, commission_percent }
export async function getWallet() {
  const result = await http.get('/wallet')
  return result.data
}