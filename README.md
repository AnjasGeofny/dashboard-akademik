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
2. Salin `.env.example` menjadi `.env`. Isi `DATABASE_URL`, `MIGRATION_DATABASE_URL`, dan `MFA_ENCRYPTION_KEY`. Buat kunci dengan perintah yang tercantum dalam contoh environment. Jangan commit `.env`.
3. Buat database kosong serta role login `simonaka_app` melalui administrator PostgreSQL. Beri role tersebut `NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`; password dari pengelola secret. `MIGRATION_DATABASE_URL` menggunakan pemilik schema, `DATABASE_URL` menggunakan role aplikasi.
4. Jalankan migrasi dan hak akses:

   ```sh
   npm run migrate
   node backend/src/db/grant-runtime.js
   npm run admin -- create pengelola "Pembuatan akun awal oleh operator sekolah"
   ```

5. Simpan kata sandi sementara yang muncul sekali. Jalankan `npm run dev` di terminal pertama dan `npm run dev:frontend` di terminal kedua. Buka Vite pada `http://localhost:5173`. `APP_ORIGIN` harus persis sama dengan origin browser; jangan mencampur `localhost` dan `127.0.0.1`.
6. Pengelola memasukkan kata sandi sementara, mendaftarkan authenticator melalui kunci yang ditampilkan, menyimpan sepuluh kode pemulihan, lalu mengganti kata sandi. Masuk kembali menggunakan kata sandi baru dan kode MFA baru.

Untuk menjalankan build dalam satu proses: `npm run build`, ubah `APP_ORIGIN` ke `http://localhost:3000`, kemudian `npm start`. `npm run preview` hanya pratinjau aset; gunakan layanan Node untuk menguji API.

Storage boleh belum diisi pada pengembangan; unggahan sertifikat akan menampilkan error yang sesuai. Produksi menolak startup tanpa storage privat dan role database terbatas. Tidak ada fallback login demo.

## Alur pengelola

- **Impor Data > Data master**: tahun ajaran, semester beserta tanggalnya, kelas, siswa, mapel, penempatan, mapel kelas, dan daftar ekstrakurikuler.
- **Impor CSV/Excel**: unduh template, unggah, periksa seluruh baris, kemudian konfirmasi. File dengan satu baris error tidak dapat di-commit. Perubahan data setelah preview mengharuskan unggah ulang.
- **Akun dan keamanan**: autentikasi ulang, buat akun, reset akun guru/siswa, nonaktifkan akun, atau ubah peran. Username siswa ditetapkan dari NIS. Kata sandi sementara berlaku 24 jam.
- **Prestasi Siswa**: pilih siswa, kelola prestasi akademik/nonakademik atau keikutsertaan ekstrakurikuler per tahun ajaran.
- **Dokumen**: tautan E-Ijazah/TKA menggunakan URL berkas Google Drive yang tervalidasi. Izin Drive tetap dikelola sekolah.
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
