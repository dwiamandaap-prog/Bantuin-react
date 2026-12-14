# Bantuin — Frontend React (Revisi 09)

Frontend demo platform bantuan mahasiswa UNESA.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka URL Vite yang muncul di terminal.

## Halaman utama

- `/` — beranda publik untuk guest
- `/beranda` — beranda setelah masuk ke mode demo
- `/pekerjaan-saya` — pekerjaan yang dibuat dan bantuan yang diajukan
- `/pesan` — percakapan
- `/wallet` — saldo dan penarikan demo
- `/profil/pengaturan` — tema dan ukuran teks
- `/admin` — panel Admin demo

## Catatan simulasi

- Login email/password terhubung ke API Laravel (`/api/v1/auth/login`); token disimpan di browser dan sesi dipulihkan lewat `/api/v1/auth/me`. Gunakan akun yang sudah ada di database backend.
- Pendaftaran dari frontend dan Google OAuth masih simulasi. Google OAuth sungguhan memerlukan konfigurasi OAuth.
- Tidak ada OTP terpisah pada rancangan Google Login. Verifikasi email ditangani penyedia identitas ketika OAuth sungguhan diintegrasikan.
- Data pekerjaan, pengajuan, chat, notifikasi, laporan, status moderasi, dan penarikan disimpan di `localStorage` browser.
- Admin membaca sumber data pekerjaan yang sama dengan aplikasi pengguna. Moderasi pekerjaan dan penangguhan akun memengaruhi tampilan pengguna.
- Pembayaran/escrow, payout, Wallet, dan penarikan adalah simulasi frontend. Tidak ada dana sungguhan yang diproses.
- Skor reputasi adalah skor demo berdasarkan rata-rata ulasan dan jumlah pekerjaan selesai. Skor ini bukan verifikasi identitas kampus dan bukan penilaian resmi UNESA.
- Pesan dan notifikasi belum realtime dan belum dikirim melalui server.

## Integrasi backend berikutnya

Hubungkan pendaftaran, otorisasi peran, data pekerjaan/profil, wallet ledger, payment gateway/escrow, proses penarikan, chat realtime, notifikasi, ulasan, dan audit aktivitas Admin. Jangan gunakan `localStorage` sebagai sumber data produksi.
