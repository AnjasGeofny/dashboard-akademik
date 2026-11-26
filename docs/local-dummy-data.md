# Data dummy lokal

`backend/scripts/seed-local-demo.js` mengisi database pengembangan dengan 400 siswa berlabel `(Dummy)`, 15 kelas per tahun ajaran, 10 mapel, dan 3 semester. Data mencakup 11.998 nilai, 3.594 catatan kehadiran bulanan, 20 prestasi, serta 400 keikutsertaan ekstrakurikuler.

Pada semester ganjil 2026/2027, dua siswa belum memiliki catatan kehadiran dan berstatus Data Belum Lengkap. Dua siswa lainnya memiliki sembilan nilai rapor. Sejak migrasi 007, jumlah mapel mengikuti rapor masing-masing siswa. Distribusi status menjadi 238 Baik, 80 Perlu Dipantau, 80 Perlu Perhatian, dan 2 Data Belum Lengkap.

Skrip hanya menerima `NODE_ENV=development`, host loopback, nama database berakhiran `_local`, dan `ALLOW_DEMO_SEED=true`. Skrip dapat dijalankan pada database tanpa siswa atau pada data dummy lama yang berisi 50 siswa. Pada data lama, skrip menambah 350 siswa dan mengisi kekurangan enam siswa. Pengisian berlangsung dalam satu transaksi dengan penanda audit agar aman dijalankan ulang.

Setelah migrasi dan konfigurasi `.env`, jalankan dari direktori proyek melalui PowerShell.

```powershell
$env:ALLOW_DEMO_SEED='true'
node backend/scripts/seed-local-demo.js
```

Akun siswa menggunakan NIS `20260001` sampai `20260400`. Akun guru bernama `guru_dummy`. Pada instalasi baru, kata sandi sementara tersimpan di `.local/dummy-accounts.json`. Jika memperbarui data dari 50 siswa, akun lama mempertahankan kata sandinya dan kata sandi untuk 350 akun baru tersimpan di `.local/dummy-accounts-51-400.json`. Kata sandi sementara berlaku 24 jam dan wajib diganti saat pertama masuk. Setelah kedaluwarsa, gunakan reset akun melalui pengelola.

Refresh browser, lalu pilih tahun ajaran `2026/2027`, semester `ganjil`. Database yang diisi adalah database yang ditunjuk `DATABASE_URL`, bukan database pengujian browser atau database pada branch frontend-only. Script seed tidak termasuk image runtime Docker.
