# Ekstrakurikuler pada Prestasi Siswa

Tab Ekstrakurikuler menampilkan nama kegiatan, tahun ajaran, peran, dan status keikutsertaan siswa. Data contoh statis berada di `src/data/extracurriculars.js` dan diberi keterangan contoh di layar. Fitur ini hanya untuk melihat data; keikutsertaan tidak menambah jumlah prestasi.

Pengelola dan guru memilih kelas serta siswa melalui alur Prestasi yang sudah ada. Akun siswa hanya melihat data miliknya. Pengambilan data menggunakan `getStudentExtracurriculars()` di `calculations.js`.

## Verifikasi

- Lint berhasil tanpa error, dengan lima warning pada kode sebelumnya. Build produksi berhasil dengan peringatan ukuran bundle.
- Smoke browser Chrome pada hasil build melalui Vite preview: akun admin, guru, dan siswa berhasil membuka ketiga tab.
- Admin dan guru: Ahmad menampilkan Futsal/Pramuka; pergantian ke Siti menampilkan Paduan Suara tanpa Futsal; Muhammad menampilkan kondisi kosong.
- Siswa: data Ahmad terlihat tanpa kontrol memilih siswa lain. Tab Ekstrakurikuler tidak menampilkan tombol tambah prestasi pada ketiga role.
- Tidak ada overflow halaman pada viewport 360, 768, dan 1440 piksel untuk ketiga role.

## Delivery gate antislop

- PASS Hard Gate: tab dapat dibuka, kondisi kosong diuji, data contoh diberi label, dan viewport diperiksa melalui browser. Tidak ada aset visual baru.
- PASS Purpose Gate: daftar memudahkan pembacaan riwayat; tab memisahkan keikutsertaan dari penghargaan; ikon Users menunjukkan kegiatan kelompok. Label status menyatakan Aktif/Selesai tanpa bergantung pada warna.
- PASS Liveliness: ENERGY 1 / RHYTHM 1 / MOTION 1 mengikuti dashboard sekolah. Poppins dan token primary mempertahankan identitas SIMONAKA; judul kegiatan menjadi fokus tiap baris, dengan jarak memisahkan metadata.
- PASS Craftsmanship: tab membungkus pada layar sempit, pengambilan data terpusat, serta pergantian siswa dan pembatasan tampilan per role diuji. Tahun ajaran dan peran memakai label langsung berbahasa Indonesia.
