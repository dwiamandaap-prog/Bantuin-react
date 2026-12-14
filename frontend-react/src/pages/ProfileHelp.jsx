import { Link } from 'react-router-dom'
import ProfileLayout from '../components/ProfileLayout'
import ProfileSectionContent from '../components/ProfileSectionContent'
import '../styles/feed.css'

function ProfileHelp({ user, profile }) {
  return (
    <ProfileLayout
      user={user}
      profile={profile}
      pageTitle="Pusat Bantuan"
      activeSection="help"
    >
      <ProfileSectionContent
        title="Pertanyaan yang sering diajukan"
        description="Panduan singkat menggunakan Bantuin."
      >
        <div className="profile-help-list">
          <details>
            <summary>Bagaimana cara meminta bantuan?</summary>
            <p>
              Tekan tombol + di Beranda, isi deskripsi tugas, lokasi, upah, dan
              pilih cara bayar. Setelah ada pelaksana yang mengambil tugasmu,
              bayar lewat Midtrans (uangmu ditahan sistem sampai tugas selesai),
              atau siapkan uang tunai bila memilih Cash. Pantau semuanya di{' '}
              <Link to="/pekerjaan-saya">Pekerjaan Saya</Link>.
            </p>
          </details>
          <details>
            <summary>Bagaimana cara mengambil tugas?</summary>
            <p>
              Buka Beranda atau Jelajahi, pilih tugas yang sesuai, lalu tekan
              Ambil Tugas. Tugas diberikan kepada pengambil pertama. Untuk tugas
              online, mulai bekerja setelah pemilik tugas membayar (dana sudah
              ditahan sistem). Tugas cash bisa langsung dimulai.
            </p>
          </details>
          <details>
            <summary>Apa bedanya pembayaran Online dan Cash?</summary>
            <p>
              Online (Midtrans) dilindungi sistem: uang ditahan dulu dan baru
              diteruskan ke pelaksana setelah kamu mengonfirmasi tugas selesai.
              Cash dibayar langsung ke pelaksana tanpa perlindungan sistem,
              karena itu hanya tersedia untuk tugas berupah kecil.
            </p>
          </details>
          <details>
            <summary>Kapan saldo masuk ke wallet?</summary>
            <p>
              Setelah pemilik tugas mengonfirmasi tugas online selesai, dana
              otomatis masuk ke wallet pelaksana secara penuh (100%, tanpa
              potongan komisi). Saldo bisa ditarik dari halaman{' '}
              <Link to="/wallet">Wallet</Link>.
            </p>
          </details>
          <details>
            <summary>Kenapa saya belum bisa membuat atau mengambil tugas?</summary>
            <p>
              Email kampus harus terverifikasi (cek link di email atau kirim
              ulang di <Link to="/profil/keamanan">Keamanan Akun</Link>) dan
              profil harus lengkap di{' '}
              <Link to="/profil/kelengkapan">Kelengkapan Profil</Link>.
            </p>
          </details>
          <details>
            <summary>Di mana saya bisa melihat pekerjaan yang selesai?</summary>
            <p>
              Buka <Link to="/riwayat-pekerjaan">Riwayat Pekerjaan</Link>. Hanya
              tugas yang sudah dikonfirmasi selesai yang tercatat.
            </p>
          </details>
        </div>
      </ProfileSectionContent>
    </ProfileLayout>
  )
}

export default ProfileHelp