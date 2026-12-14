// Opsi pembacaan posisi. Pembacaan cepat dulu (Wi-Fi/jaringan/cache), baru GPS
// akurat bila gagal: laptop dan sebagian HP sering timeout bila langsung
// memaksa GPS akurasi tinggi.
const FAST_OPTIONS = { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
const ACCURATE_OPTIONS = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }

function readPosition(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      reject,
      options,
    )
  })
}

function toFriendlyError(error) {
  if (error?.code === 1) {
    return new Error('Izinkan akses lokasi di browser untuk menandai tugas selesai.')
  }

  return new Error(
    'Lokasi belum dapat ditentukan. Pastikan GPS/lokasi aktif atau coba lagi di area dengan sinyal yang lebih baik.',
  )
}

export async function getCurrentCoordinates() {
  if (!navigator.geolocation) {
    throw new Error('Browser ini tidak mendukung akses lokasi.')
  }

  try {
    return await readPosition(FAST_OPTIONS)
  } catch (fastError) {
    // Izin ditolak: tidak ada gunanya mencoba lagi.
    if (fastError?.code === 1) throw toFriendlyError(fastError)
  }

  try {
    return await readPosition(ACCURATE_OPTIONS)
  } catch (error) {
    throw toFriendlyError(error)
  }
}