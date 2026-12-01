# SIMONAKA

Sistem Monitoring Akademik SMA Patra Dharma Balikpapan. React dan D3 membaca API Express; PostgreSQL menyimpan data akademik, sesi, staging impor, dan audit. Sertifikat memakai bucket privat Supabase. Orang tua menggunakan akun siswa.

Implementasi lokal tersedia. **Belum siap dinyatakan lulus rilis sekolah** sampai verifikasi staging, storage, ZAP, dan pemulihan objek selesai. Lihat [bukti pengujian](docs/backend-verification.md).

## Struktur

```text
frontend/    React 19, Vite 8, Tailwind 4, D3
backend/     Express, PostgreSQL, migrasi, tes, skrip operator
docs/        Kontrak API, model ancaman, panduan operasi
Dockerfile   Build frontend dan layanan Node non-root
render.yaml  Blueprint aplikasi; database dan storage disiapkan terpisah
```

Halaman aktif memakai `LiveOverview`, `LiveStudent`, `LiveRecords`, `LiveImports`, dan `Accounts`. Kode prototipe lama di `frontend/src/data/` dan halaman lama dipertahankan sebagai referensi perubahan sebelumnya, tidak diimpor oleh aplikasi aktif dan tidak disertakan sebagai sumber mock di image Docker.

## Menjalankan lokal

Gunakan Node 24 LTS dan PostgreSQL 17. Node 22.14 digunakan dalam pengujian lokal; CI dan container memakai Node 24. Pilihan LTS mengikuti [daftar rilis Node](https://nodejs.org/en/about/previous-releases).

1. Jalankan `npm ci` dari root. Pada PowerShell dengan kebijakan skrip terbatas, gunakan `npm.cmd`.
2. Salin `.env.example` menjadi `.env`. Isi `DATABASE_URL` dan `MIGRATION_DATABASE_URL`. Jangan commit `.env`.
3. Buat database kosong serta role login `simonaka_app` melalui administrator PostgreSQL. Beri role tersebut `NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`; password dari pengelola secret. `MIGRATION_DATABASE_URL` menggunakan pemilik schema, `DATABASE_URL` menggunakan role aplikasi.
4. Jalankan migrasi dan hak akses:

   ```sh
   npm run migrate
   node backend/src/db/grant-runtime.js
   npm run admin -- create pengelola "Pembuatan akun awal oleh operator sekolah"
   ```

5. Simpan kata sandi sementara yang muncul sekali. Jalankan `npm run dev` di terminal pertama dan `npm run dev:frontend` di terminal kedua. Buka Vite pada `http://localhost:5173`. `APP_ORIGIN` harus persis sama dengan origin browser; jangan mencampur `localhost` dan `127.0.0.1`.
6. Pengelola masuk dengan username dan kata sandi sementara, mengganti kata sandi, lalu masuk kembali dengan kata sandi baru.

Untuk menjalankan build dalam satu proses: `npm run build`, ubah `APP_ORIGIN` ke `http://localhost:3000`, kemudian `npm start`. `npm run preview` hanya pratinjau aset; gunakan layanan Node untuk menguji API.

Storage boleh belum diisi pada pengembangan; unggahan sertifikat akan menampilkan error yang sesuai. Produksi menolak startup tanpa storage privat dan role database terbatas. Tidak ada fallback login demo.

## Alur pengelola

- **Administrasi → Data Master**: tahun ajaran, semester beserta tanggalnya, kelas, siswa, mapel, penempatan, mapel kelas, dan daftar ekstrakurikuler.
- **Impor Data → Akademik per Semester**. Pilih periode, unduh Excel, lalu isi sheet Siswa dan Kelas, Nilai Rapor, atau Kehadiran Semester. Setiap baris kehadiran berisi NIS dan jumlah hadir, sakit, alpa, serta izin sepanjang semester. Data bulanan lama tetap digunakan sampai ada rekap semester. Periksa periode, jumlah mapel, serta kesalahan per sheet sebelum menyimpan.
- **Akun siswa baru**. Penambahan siswa aktif melalui Data Master atau impor otomatis membuat akun dengan username NIS. Kata sandi awal menggunakan awalan `smardha` dan enam karakter acak. Dari Data Master, salin kata sandi yang ditampilkan sekali. Setelah impor, unduh daftar akun baru sebelum meninggalkan halaman. Siswa langsung masuk ke dashboard dan dapat mengganti kata sandi melalui menu akun. Apabila daftar hilang, pengelola dapat mereset kata sandi melalui Kelola Akun.
- **Impor Data → Alumni**. Isi NIS dan tahun lulus untuk siswa terdaftar. Untuk alumni arsip, tambahkan nama lengkap dan jenis kelamin. NISN opsional.
- **Administrasi → Kelola Akun**: konfirmasi kata sandi pengelola (berlaku lima menit), buat akun, reset akun guru/siswa, atau nonaktifkan akun. Peran ditetapkan saat akun dibuat. Username siswa ditetapkan dari NIS. Kata sandi sementara berlaku 24 jam.
- **Prestasi Siswa**: pilih siswa, kelola prestasi akademik/nonakademik atau keikutsertaan ekstrakurikuler per tahun ajaran.
- **Impor Data**. Pilih Hasil TKA atau E-Ijazah dan unggah beberapa PDF bernama NIS (misalnya `00123.pdf`, maksimal 1 MB per PDF). Periksa nama siswa dan centang penggantian dokumen lama sebelum menyimpan. Unggahan memerlukan bucket Supabase privat. Tautan Google Drive lama tetap dapat dibuka.
- Guru hanya membaca. Siswa hanya membaca profil, analitik, prestasi, ekstrakurikuler, dan berkas miliknya.

## Verifikasi

```sh
npm run lint
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

Untuk tes integrasi, set `TEST_DATABASE_URL` ke PostgreSQL pengujian dengan hak membuat database dan role. Tes membuat database berawalan `simonaka_test_` lalu menghapusnya. Tanpa variabel tersebut, suite integrasi dilewati; hasil seperti itu belum cukup untuk rilis.

[Panduan operasi](docs/operations.md) mencakup deployment, backup, restore, dan insiden. [Arsitektur dan ancaman](docs/backend-architecture.md) menjelaskan batas kepercayaan, aturan data, dan kontrak D3. OpenAPI tersedia di `/api/v1/openapi.json` setelah masuk, dan salinan repo ada pada [docs/openapi.json](docs/openapi.json).
