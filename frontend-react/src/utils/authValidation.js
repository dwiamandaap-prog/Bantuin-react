export const UNIVERSITY_EMAIL_PATTERN =
  '[\\w.+\\-]+@(mhs\\.unesa\\.ac\\.id|unesa\\.ac\\.id)'
export const UNIVERSITY_EMAIL_TITLE =
  'Gunakan email kampus UNESA (@mhs.unesa.ac.id atau @unesa.ac.id).'

export const UNIVERSITY_EMAIL_REGEX =
  /^[\w.+-]+@(mhs\.unesa\.ac\.id|unesa\.ac\.id)$/i

const PHONE_REGEX = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/

export function validatePhone(phone) {
  return PHONE_REGEX.test((phone || '').trim())
    ? ''
    : 'Nomor telepon tidak valid (8 sampai 20 digit).'
}

// Mengikuti aturan BE: minimal 8 karakter, huruf besar, huruf kecil, dan angka.
export function validatePasswordStrength(password) {
  if (!password || password.length < 8) return 'Password minimal 8 karakter.'
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return 'Password harus mengandung huruf besar dan huruf kecil.'
  }
  if (!/[0-9]/.test(password)) return 'Password harus mengandung angka.'
  return ''
}

export function validateRegistration({
  name,
  phone,
  email,
  password,
  passwordConfirmation,
}) {
  const errors = {}

  if (!name.trim()) errors.name = 'Nama lengkap wajib diisi.'

  const phoneError = validatePhone(phone)
  if (phoneError) errors.phone = phoneError

  if (!UNIVERSITY_EMAIL_REGEX.test(email.trim())) {
    errors.email = UNIVERSITY_EMAIL_TITLE
  }

  const passwordError = validatePasswordStrength(password)
  if (passwordError) {
    errors.password = passwordError
  } else if (password !== passwordConfirmation) {
    errors.password_confirmation = 'Konfirmasi password tidak sama.'
  }

  return errors
}

// { field: ['pesan1', 'pesan2'] } -> { field: 'pesan1' }
export function firstErrors(errors) {
  if (!errors) return {}

  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? messages[0] : String(messages),
    ]),
  )
}