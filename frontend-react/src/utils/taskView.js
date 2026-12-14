const NUMBER_FORMAT = new Intl.NumberFormat('id-ID')

const CATEGORY_LABELS = {
  jastip_makanan: 'Jastip Makanan',
  antar_barang: 'Antar Barang',
  print_fotokopi: 'Print & Fotokopi',
  jasa_kampus: 'Jasa Kampus',
  lainnya: 'Lainnya',
}

const STATUS_LABELS = {
  pending: 'Tersedia',
  claimed: 'Diambil',
  in_progress: 'Sedang dikerjakan',
  delivered: 'Menunggu konfirmasi',
  confirmed: 'Selesai',
  disputed: 'Sengketa',
  expired: 'Kedaluwarsa',
  cancelled: 'Dibatalkan',
}

const URGENCY_LABELS = { low: 'Santai', normal: 'Normal', high: 'Mendesak' }

export const PAYMENT_METHOD_LABELS = { midtrans: 'Online (Midtrans)', cash: 'Cash' }

// Status yang tidak akan berubah lagi (tidak perlu polling).
export const TERMINAL_STATUSES = ['confirmed', 'cancelled', 'expired']

// ---------- Format ----------

export function formatRupiah(value) {
  return `Rp${NUMBER_FORMAT.format(Number(value) || 0)}`
}

export function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatRelativeTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'Baru saja'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} menit lalu`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} jam lalu`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} hari lalu`

  return formatDateTime(value)
}

// "print_fotokopi" -> "Print & Fotokopi"; slug baru dari ML ikut di-humanize.
export function humanizeCategory(slug) {
  if (!slug) return 'Lainnya'
  if (CATEGORY_LABELS[slug]) return CATEGORY_LABELS[slug]

  return String(slug)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function getUrgencyLabel(urgency) {
  return URGENCY_LABELS[urgency] || URGENCY_LABELS.normal
}

// ---------- Peran & pembayaran ----------

export function isCashTask(task) {
  return task?.payment_method === 'cash'
}

// Dana sudah aman: cash selalu dianggap aman; Midtrans harus held/released.
export function isPaymentSecured(task) {
  return isCashTask(task) || ['held', 'released'].includes(task?.payment?.status)
}

export function getTaskRole(task, userId) {
  if (!userId) return 'guest'
  if (Number(task.requester_id) === Number(userId)) return 'requester'
  if (task.runner_id && Number(task.runner_id) === Number(userId)) return 'runner'
  return 'viewer'
}

export function getStatusLabel(task) {
  if (task.status === 'claimed') {
    return isPaymentSecured(task) ? 'Siap dikerjakan' : 'Menunggu pembayaran'
  }

  return STATUS_LABELS[task.status] || task.status
}

// Untuk kelas CSS lencana status: open | waiting | active | review | done | danger
export function getStatusTone(task) {
  switch (task.status) {
    case 'pending':
      return 'open'
    case 'claimed':
      return isPaymentSecured(task) ? 'active' : 'waiting'
    case 'in_progress':
      return 'active'
    case 'delivered':
      return 'review'
    case 'confirmed':
      return 'done'
    default:
      return 'danger'
  }
}

// Pelacakan lokasi runner hanya berlaku saat tugas sedang dikerjakan.
export function isLiveTrackingActive(task) {
  return task?.status === 'in_progress'
}

/**
 * Aksi yang boleh ditampilkan untuk user pada tugas ini. Aturan sama dengan
 * yang dipaksakan BE, jadi FE tidak pernah menawarkan tombol yang pasti ditolak.
 *
 *  claim    : calon pelaksana mengambil tugas (cash langsung berstatus dikerjakan)
 *  unclaim  : pelaksana melepas klaim (Midtrans: selagi belum dibayar;
 *             cash: sampai ditandai selesai diantar)
 *  pay      : requester membayar lewat Midtrans
 *  start    : pelaksana mulai bekerja (hanya Midtrans, setelah dana aman)
 *  deliver  : pelaksana menandai selesai diantar (cek GPS)
 *  confirm  : requester mengonfirmasi selesai
 *  edit / delete / cancel : requester, hanya saat pending
 */
export function getTaskActions(task, userId) {
  const role = getTaskRole(task, userId)
  const secured = isPaymentSecured(task)
  const cash = isCashTask(task)
  const actions = []

  switch (task.status) {
    case 'pending':
      if (role === 'viewer') actions.push('claim')
      if (role === 'requester') actions.push('edit', 'cancel', 'delete')
      break

    case 'claimed':
      if (role === 'requester' && !cash && !secured) actions.push('pay')
      if (role === 'runner') {
        if (secured) actions.push('start')
        if (!secured || cash) actions.push('unclaim')
      }
      break

    case 'in_progress':
      if (role === 'runner') {
        actions.push('deliver')
        if (cash) actions.push('unclaim')
      }
      break

    case 'delivered':
      if (role === 'requester') actions.push('confirm')
      break

    default:
      break
  }

  return actions
}

// Petunjuk satu kalimat tentang langkah berikutnya, sesuai peran user.
export function getNextStepHint(task, userId) {
  const role = getTaskRole(task, userId)
  const cash = isCashTask(task)
  const secured = isPaymentSecured(task)

  if (task.status === 'pending') {
    if (role === 'requester') return 'Menunggu ada pelaksana yang mengambil tugasmu.'
    return cash
      ? 'Tugas cash: begitu kamu mengambilnya, tugas langsung berstatus dikerjakan dan upah dibayar tunai.'
      : 'Ambil tugas ini jika kamu bisa mengerjakannya sekarang.'
  }

  if (task.status === 'claimed') {
    if (!secured) {
      return role === 'requester'
        ? 'Bayar sekarang agar dana ditahan aman oleh sistem dan pelaksana bisa mulai bekerja.'
        : 'Menunggu pemilik tugas membayar. Jika tidak dibayar dalam waktu tertentu, tugas kembali ke daftar.'
    }
    return role === 'runner'
      ? 'Dana sudah ditahan sistem. Kamu bisa mulai bekerja.'
      : 'Dana sudah aman. Pelaksana akan segera memulai.'
  }

  if (task.status === 'in_progress') {
    if (role === 'runner') {
      return cash
        ? 'Tugas cash sedang kamu kerjakan. Upah dibayar tunai oleh pemilik tugas. Tandai selesai setelah tugas diantar.'
        : 'Tandai selesai setelah barang/tugas diantar ke lokasi tujuan.'
    }
    return 'Pelaksana sedang mengerjakan tugasmu. Pantau posisinya di peta bila ia membagikan lokasi.'
  }

  if (task.status === 'delivered') {
    return role === 'requester'
      ? cash
        ? 'Pastikan tugas sudah selesai dan upah tunai sudah kamu berikan, lalu konfirmasi.'
        : 'Jika tugas sudah beres, konfirmasi agar dana diteruskan ke pelaksana.'
      : 'Menunggu pemilik tugas mengonfirmasi.'
  }

  if (task.status === 'confirmed') {
    return cash
      ? 'Tugas selesai.'
      : role === 'runner'
        ? 'Tugas selesai. Upah sudah masuk ke Wallet-mu.'
        : 'Tugas selesai. Dana sudah diteruskan ke pelaksana.'
  }

  return ''
}