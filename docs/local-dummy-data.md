# Data dummy lokal

`backend/scripts/seed-local-demo.js` mengisi database pengembangan dengan 50 siswa berlabel `(Dummy)`, 5 kelas per tahun ajaran, 10 mapel, dan 3 semester. Data mencakup 1.495 nilai, 435 catatan kehadiran bulanan, 20 prestasi, serta 50 keikutsertaan ekstrakurikuler.

Semester ganjil 2026/2027 memuat 20 siswa berstatus Baik, 10 Perlu Dipantau, 10 Perlu Perhatian, dan 10 dengan data belum lengkap. Sebagian nilai atau kehadiran sengaja tidak diisi untuk menguji kondisi tersebut. Sertifikat dan tautan dokumen tidak dibuat karena tidak ada berkas nyata yang diunggah.

Skrip hanya menerima `NODE_ENV=development`, host loopback, nama database berakhiran `_local`, dan `ALLOW_DEMO_SEED=true`. Eksekusi pertama memerlukan tabel siswa kosong. Seluruh pengisian berlangsung dalam satu transaksi. Penanda audit membuat eksekusi ulang tidak menggandakan data atau mereset password. Akun pengelola yang sudah ada tidak diubah.

Untuk menyiapkan lingkungan lokal baru melalui PowerShell, setelah migrasi dan konfigurasi `.env`:

```powershell
$env:ALLOW_DEMO_SEED='true'
node backend/scripts/seed-local-demo.js
```

Akun siswa menggunakan NIS `20260001` sampai `20260050`. Akun guru bernama `guru_dummy`. Password sementara acak dicatat satu kali ke `.local/dummy-accounts.json`, yang diabaikan Git. Akun tersebut wajib mengganti password saat masuk pertama dan password sementara berlaku 24 jam; setelah kedaluwarsa, gunakan reset akun melalui pengelola. Password PostgreSQL tidak menjadi password akun aplikasi.

Refresh browser, lalu pilih tahun ajaran `2026/2027`, semester `ganjil`. Database yang diisi adalah database yang ditunjuk `DATABASE_URL`, bukan database pengujian browser atau database pada branch frontend-only. Script seed tidak termasuk image runtime Docker.
