import http from './http'

// { has_password, google_linked, email_verified, campus_verified, active_sessions }
export async function getAccountSecurity() {
  const result = await http.get('/account/security')
  return result.data
}

export function changePassword({ currentPassword, password, passwordConfirmation }) {
  return http.put('/account/password', {
    current_password: currentPassword || undefined,
    password,
    password_confirmation: passwordConfirmation,
  })
}

export function logoutOtherDevices() {
  return http.post('/account/logout-others')
}