# BANTUIN Frontend — Revisi 10

Basis: `bantuin-revisi-09(1).zip`.

## Perubahan
- Menaikkan skala tipografi global dan memperbesar tipografi halaman admin, termasuk navigasi, statistik, tabel, label status, tombol, dan deskripsi.
- Menghapus aturan ukuran font global duplikat yang sebelumnya saling menimpa; pilihan Kecil/Sedang/Besar sekarang memakai satu skala konsisten yang tersimpan di localStorage.
- Menambahkan hapus notifikasi per item dan hapus semua notifikasi dengan konfirmasi.
- Menambahkan penjagaan kelengkapan profil sebelum fitur anggota tertentu dapat digunakan; halaman kelengkapan dan edit profil tetap dapat diakses agar pengguna bisa melengkapi datanya.
- Mengarahkan percakapan berdasarkan pasangan pengguna, sehingga beberapa pekerjaan antara dua pengguna tampil dalam satu thread; pesan baru menyimpan ID dan judul pekerjaan sebagai konteks.
- Menambahkan transisi masuk ringan dan hover feedback, dengan dukungan prefers-reduced-motion.

## Batasan demo
- Autentikasi Google, pesan realtime, notifikasi server, pembayaran, wallet, dan penarikan masih simulasi frontend/localStorage. Belum terhubung ke backend atau payment gateway.
- Pengaturan ukuran font dan tema disimpan di browser.

## Pengujian
- Arsip sumber dibuat dari Revisi 09 dan diperiksa struktur file-nya.
- Build Vite belum dapat dijalankan di lingkungan pembuatan ZIP karena instalasi dependency gagal mengakses registry npm (DNS EAI_AGAIN). Jalankan `npm install` di komputer Windows sebelum `npm run dev`.

## Perbaikan lanjutan berdasarkan uji tampilan (Revisi 10.1)
- Setelah menekan Daftar dengan Google (demo), profil demo dikosongkan dan pengguna langsung diarahkan ke halaman Kelengkapan Profil. Google OAuth tetap belum diaktifkan.
- Mengecilkan label kategori di Beranda agar tidak mendominasi area feed.
- Mengelompokkan percakapan berdasarkan pasangan pengguna dan menyaring thread langsung lama yang menduplikasi pasangan yang sama.
- Membuat area pesan mengisi tinggi viewport; header dan kolom input tetap terlihat, sedangkan riwayat chat menjadi area scroll tersendiri di desktop dan mobile.
- Menambahkan auto-scroll ke pesan terbaru setelah percakapan dibuka atau pesan baru masuk.
- Menyembunyikan tombol mengambang Minta Bantuan pada halaman Pesan dan Wallet di desktop maupun mobile.

## Revisi 10.2 — Ulasan profil publik
- Profil publik menampilkan daftar ulasan yang diterima: nama pemberi ulasan, rating, komentar, tanggal, dan pekerjaan terkait.
- Ulasan hanya ditampilkan jika transaksi berstatus `completed` dan rating pada transaksi tersedia.
- Arah ulasan mengikuti skema transaksi: `ownerRating` adalah ulasan pemilik untuk pelaksana; `workerRating` adalah ulasan pelaksana untuk pemilik.
- Formulir rating memberi tahu pengguna bahwa nama, rating, komentar, dan pekerjaan terkait akan terlihat pada profil publik.
- Belum ada ulasan contoh yang dibuat otomatis; daftar kosong ditampilkan sampai transaksi demo yang selesai benar-benar memiliki ulasan.
