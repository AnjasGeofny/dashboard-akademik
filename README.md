# Dashboard Monitoring Akademik

Dashboard Monitoring Akademik membantu SMA Patra Dharma Balikpapan memantau perkembangan siswa. Pengelola memasukkan data siswa, nilai, kehadiran, prestasi, dan dokumen. Guru dapat melihat data akademik. Siswa dan orang tua memakai akun siswa yang sama untuk melihat data siswa tersebut.

**Jika sekolah sudah memberi Anda alamat situs dan akun**, buka alamat itu di browser dan masuk dengan akun Anda. Anda tidak perlu memasang apa pun. Jika lupa kata sandi, hubungi Tata Usaha.

Panduan ini ditujukan kepada orang yang ingin menjalankan dashboard di komputer Windows sendiri. Setelah selesai, Anda bisa membuka [http://localhost:3000](http://localhost:3000) dan masuk sebagai pengelola. `localhost` berarti komputer yang sedang Anda gunakan.

Gunakan data fiktif untuk latihan. Sebelum sekolah memakai sistem ini dengan data asli, tim teknis masih perlu menyelesaikan pengujian di lingkungan uji, pemeriksaan keamanan ZAP, serta uji penyimpanan dan pemulihan berkas. Lihat [hasil verifikasi](docs/backend-verification.md).

- [Instalasi pertama di Windows](#instalasi-pertama-di-windows)
- [Menjalankan kembali dan menutup aplikasi](#menjalankan-kembali-dan-menutup-aplikasi)
- [Mengisi data pertama](#mengisi-data-pertama)
- [Mengatasi kendala](#mengatasi-kendala)
- [Catatan untuk pengembang](#catatan-untuk-pengembang)

## Instalasi pertama di Windows

Siapkan koneksi internet untuk mengunduh program dan paket aplikasi. Jalankan perintah **satu baris sesuai urutan** dan tekan **Enter** setiap selesai mengetik satu perintah. Jika muncul kesalahan, perbaiki dahulu sebelum lanjut.

### 1. Pasang dua program pendukung

1. Buka [unduhan Node.js](https://nodejs.org/en/download). Pilih versi **24 LTS**, Windows, lalu unduh **Windows Installer (.msi)**. Jalankan berkas itu dan ikuti pilihan bawaan sampai selesai. Node.js menjalankan aplikasi. Program npm yang ikut terpasang mengunduh paket yang dibutuhkan aplikasi.
2. Buka [unduhan PostgreSQL untuk Windows](https://www.postgresql.org/download/windows/). Klik **Download the installer**, lalu pilih PostgreSQL **17** untuk Windows x86-64 jika komputer Anda memakai Windows 64-bit Intel atau AMD. PostgreSQL menyimpan data akademik.
3. Jalankan pemasang PostgreSQL. Pastikan **PostgreSQL Server** dan **Command Line Tools** terpilih. Saat diminta, buat dan simpan kata sandi untuk akun administrator `postgres`. Biarkan nomor sambungan (*port*) di `5432`. Anda boleh melewati Stack Builder di akhir pemasangan.

Jika PostgreSQL sudah terpasang, gunakan kata sandi dan port yang sudah ada. Jika port berbeda, sesuaikan angka `5432` di langkah 3 dan 4.

### 2. Buka folder proyek dan pasang paket

Jika menerima berkas ZIP, klik kanan lalu pilih **Extract All / Ekstrak Semua**. Buka hasil ekstraksi di File Explorer. Jika Anda sudah punya salinan proyek, langsung buka foldernya.

Cari folder yang memuat **backend**, **frontend**, **package.json**, **package-lock.json**, dan **.env.example** sekaligus. Inilah folder utama proyek. Klik bilah alamat File Explorer di bagian atas, ketik `cmd`, lalu tekan **Enter**. Windows akan membuka jendela Command Prompt di folder tersebut.

Periksa kedua program berikut di Command Prompt.

```bat
node -v
npm -v
```

Perintah pertama seharusnya menampilkan versi seperti `v24.x.x` dan perintah kedua menampilkan nomor versi npm. Lanjutkan di jendela yang sama.

```bat
npm ci
```

Tunggu sampai Anda bisa mengetik perintah lagi. Jika tidak ada pesan `npm error`, paket untuk tampilan dan server sudah terpasang. Biarkan jendela ini terbuka untuk langkah 4.

### 3. Buat tempat penyimpanan data

Buka menu **Start**, cari **SQL Shell (psql)**, lalu buka. Jendela ini khusus untuk perintah PostgreSQL.

1. Tekan **Enter** pada setiap pertanyaan jika nilai dalam kurung sudah sesuai, yaitu Server `localhost`, Database `postgres`, Port `5432`, dan Username `postgres`.
2. Ketik kata sandi `postgres` dari langkah 1 dan tekan **Enter**. Karakter kata sandi tidak terlihat saat Anda mengetik. Tunggu sampai muncul `postgres=#`.
3. Jalankan tiga baris di bawah satu per satu. Baris pertama membuat basis data kosong. Baris kedua membuat akun terbatas yang akan dipakai aplikasi. Baris terakhir meminta Anda membuat kata sandi untuk akun itu.

```sql
CREATE DATABASE dashboard_akademik;
CREATE ROLE dashboard_akademik_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
\password dashboard_akademik_app
```

Ketik kata sandi baru untuk `dashboard_akademik_app` dua kali sesuai permintaan. Gunakan kata sandi yang berbeda dari milik `postgres`. Simpan keduanya. Ketik `\q` lalu tekan **Enter** untuk keluar dari [SQL Shell](https://www.postgresql.org/docs/17/app-psql.html).

Jika muncul `already exists`, periksa apakah komputer ini sudah memiliki instalasi Dashboard Monitoring Akademik. Jangan menghapus basis data atau mengganti kata sandi akun yang digunakan instalasi lain.

### 4. Hubungkan dashboard ke PostgreSQL

Kembali ke **Command Prompt** dari langkah 2. Perintah pertama membuat salinan pengaturan hanya jika berkas `.env` belum ada. Perintah kedua membukanya di Notepad.

```bat
if not exist .env copy .env.example .env
notepad .env
```

Jika Notepad menawarkan membuat berkas kosong, batalkan dan periksa kembali folder pada langkah 2. Untuk pemasangan baru, ganti lima baris pertama di `.env` dengan enam baris berikut. Baris `RUNTIME_DB_ROLE` memberi tahu skrip pemberian izin akun mana yang Anda buat di langkah 3. Biarkan baris lainnya tetap ada.

```dotenv
NODE_ENV=development
PORT=3000
APP_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://dashboard_akademik_app:SANDI_APLIKASI@localhost:5432/dashboard_akademik
MIGRATION_DATABASE_URL=postgresql://postgres:SANDI_POSTGRES@localhost:5432/dashboard_akademik
RUNTIME_DB_ROLE=dashboard_akademik_app
```

- Ganti `SANDI_APLIKASI` dengan kata sandi `dashboard_akademik_app` dari langkah 3. Aplikasi memakai akun ini untuk membaca dan menyimpan data.
- Ganti `SANDI_POSTGRES` dengan kata sandi `postgres` dari langkah 1. Alat pemasangan memakai akun ini untuk membuat tabel dan memberi izin.
- Jika kata sandi mengandung tanda khusus, tulis tanda itu dalam bentuk kode URL **hanya pada bagian kata sandi**. Misalnya, tulis `@` sebagai `%40`, `#` sebagai `%23`, `/` sebagai `%2F`, `:` sebagai `%3A`, dan `%` sebagai `%25`. Saat masuk ke SQL Shell, tetap ketik kata sandi asli.

Untuk menyimpan arsip daftar akun hasil impor, buat kunci sekali di Command Prompt.

```bat
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Salin seluruh hasil sepanjang 64 karakter ke belakang tanda `=` pada baris `IMPORT_ACCOUNTS_ENCRYPTION_KEY=` di Notepad. Biarkan isian `S3_` kosong untuk latihan lokal. Tekan **Ctrl+S** lalu tutup Notepad.

**Rahasiakan berkas `.env`.** Jangan mengunggahnya ke Git, mengirim tangkapan layarnya, atau membagikan isinya. Simpan kunci tersebut agar arsip lama tetap bisa dibaca.

### 5. Siapkan tabel dan buat akun pengelola

Di Command Prompt yang sama, jalankan perintah berikut untuk membuat tabel. Proses ini disebut migrasi.

```bat
npm run migrate
```

Pada pemasangan baru, Anda akan melihat beberapa baris `Migrasi selesai`. Jika semua migrasi sudah pernah berjalan, perintah ini dapat selesai tanpa menampilkan nama berkas. Selanjutnya, beri akun aplikasi izin mengakses tabel.

```bat
node backend/src/db/grant-runtime.js
```

Setelah muncul `Hak akses runtime diperbarui`, buat akun pertama untuk masuk lewat browser.

```bat
npm run admin -- create pengelola "Pembuatan akun awal oleh operator sekolah"
```

Simpan kata sandi sementara yang muncul **sekali** dan berlaku **24 jam**. Nama pengguna Anda adalah `pengelola`. Kedua akun PostgreSQL tadi hanya untuk sambungan basis data.

### 6. Jalankan aplikasi dan masuk

Perintah pertama menyiapkan tampilan aplikasi. Tunggu hingga selesai, lalu jalankan perintah kedua untuk menyalakan server.

```bat
npm run build
npm start
```

1. Tunggu sampai muncul pesan yang memuat `berjalan pada port 3000`. Biarkan Command Prompt tetap terbuka.
2. Buka [pemeriksaan koneksi](http://localhost:3000/api/health) di browser. Jika terlihat `{"status":"ok"}`, server berhasil menghubungi PostgreSQL.
3. Buka [http://localhost:3000](http://localhost:3000). Isi **NIS / Username** dengan `pengelola`, masukkan kata sandi sementara, lalu klik **Masuk**.
4. Pada halaman **Ganti kata sandi sementara**, masukkan lagi kata sandi sementara dan buat kata sandi baru sepanjang 8 sampai 128 karakter. Klik **Simpan kata sandi**.
5. Masuk kembali dengan nama `pengelola` dan kata sandi baru. Jika Anda bisa membuka **Administrasi > Data Master**, pemasangan berhasil. Dashboard bisa masih kosong karena Anda belum memasukkan data siswa.

## Menjalankan kembali dan menutup aplikasi

Setelah komputer menyala kembali, buka folder utama proyek, ketik `cmd` di bilah alamat File Explorer, lalu tekan **Enter**. Selama PostgreSQL berjalan, Anda hanya perlu menjalankan satu perintah.

```bat
npm start
```

Buka [http://localhost:3000](http://localhost:3000). Anda tidak perlu mengulang pemasangan atau membuat akun lagi.

Untuk berhenti, keluar dari akun, kembali ke Command Prompt, lalu tekan **Ctrl+C**. Jika muncul pertanyaan `Terminate batch job (Y/N)?`, ketik `Y` lalu tekan **Enter**. Menutup tab browser saja membiarkan server tetap berjalan.

PostgreSQL menyimpan data akademik. Saat memakai pengaturan lokal di atas, aplikasi menyimpan unggahan di folder `.local/uploads/`. Cadangkan basis data dan folder tersebut bersama-sama. Menyalin folder proyek saja tidak mencadangkan isi PostgreSQL.

## Mengisi data pertama

Untuk latihan, mulai dengan satu tahun ajaran, satu semester, satu kelas, dan satu siswa fiktif. Tempatkan siswa di kelas, lalu tambahkan mata pelajaran dan hubungkan dengan kelas sebelum mencoba impor nilai.

- **Administrasi → Data Master**: tahun ajaran, semester beserta tanggalnya, kelas, siswa, mapel, penempatan, mapel kelas, dan daftar ekstrakurikuler.
- **Impor Data → Akademik per Semester**. Pilih periode, unduh Excel, lalu isi sheet Siswa dan Kelas, Nilai Rapor, atau Kehadiran Semester. Setiap baris kehadiran berisi NIS dan jumlah hadir, sakit, alpa, serta izin sepanjang semester. Data bulanan lama tetap digunakan sampai ada rekap semester. Periksa periode, jumlah mapel, serta kesalahan per sheet sebelum menyimpan.
- **Akun siswa baru**. Penambahan siswa aktif melalui Data Master atau impor otomatis membuat akun dengan username NIS. Kata sandi awal menggunakan awalan `smardha` dan enam karakter acak. Dari Data Master, salin kata sandi yang ditampilkan sekali. Setelah impor, unduh daftar akun baru sebelum meninggalkan halaman. Siswa langsung masuk ke dashboard dan dapat mengganti kata sandi melalui menu akun. Apabila daftar hilang, pengelola dapat mereset kata sandi melalui Kelola Akun.
- **Impor Data → Alumni**. Isi NIS dan tahun lulus untuk siswa terdaftar. Untuk alumni arsip, tambahkan nama lengkap dan jenis kelamin. NISN opsional.
- **Administrasi → Kelola Akun**: konfirmasi kata sandi pengelola (berlaku lima menit), buat akun, reset akun guru/siswa, atau nonaktifkan akun. Peran ditetapkan saat akun dibuat. Username siswa ditetapkan dari NIS. Kata sandi sementara berlaku 24 jam.
- **Prestasi Siswa**: pilih siswa, kelola prestasi akademik/nonakademik atau keikutsertaan ekstrakurikuler per tahun ajaran.
- **Impor Data**. Pilih Hasil TKA atau E-Ijazah dan unggah beberapa PDF dengan nama sesuai NIS (misalnya `00123.pdf`, maksimal 1 MB per PDF). Periksa nama siswa dan centang penggantian dokumen lama sebelum menyimpan. Pada server produksi, siapkan penyimpanan privat yang kompatibel dengan S3, misalnya Railway Bucket. Tautan Google Drive lama tetap dapat dibuka.
- Guru hanya membaca. Siswa hanya membaca profil, analitik, prestasi, ekstrakurikuler, dan berkas miliknya.

## Mengatasi kendala

| Gejala | Langkah yang bisa Anda coba |
| --- | --- |
| `node` atau `npm` tidak dikenali | Tutup Command Prompt, lalu buka kembali setelah memasang Node.js. Periksa lagi dengan `node -v` dan `npm -v`. |
| PowerShell memblokir `npm.ps1` | Buka `cmd` melalui File Explorer seperti langkah 2. Perintah penyalinan di langkah 4 memakai sintaks Command Prompt. |
| npm tidak menemukan `package.json` atau `package-lock.json` | Ketik `dir`. Jika kedua berkas tidak terlihat, buka folder utama proyek dan ulangi perintah dari sana. |
| `DATABASE_URL wajib diisi` | Ketik `dir /a .env*`. Pastikan nama berkas tepat `.env`, tanpa akhiran `.txt`, dan letaknya sejajar dengan `package.json` utama. |
| `ECONNREFUSED` pada port PostgreSQL | Tekan **Windows+R**, ketik `services.msc`, lalu tekan **Enter**. Cari layanan PostgreSQL dan klik **Start** jika berhenti. Periksa port pada kedua baris koneksi di `.env`. |
| `password authentication failed` | Lihat nama akun dalam pesan kesalahan. Cocokkan kembali kata sandi akun itu dengan baris koneksi di langkah 4, termasuk kode untuk tanda khusus. |
| `relation "app.migrations" does not exist` atau `permission denied` | Pastikan kedua alamat basis data menunjuk ke database yang sama. Ulangi migrasi dan pemberian izin di langkah 5 tanpa membuat akun lagi. |
| `EADDRINUSE` | Port 3000 sedang dipakai. Periksa apakah aplikasi sudah berjalan di jendela lain. Jika aplikasi lain memakai port itu, ubah `PORT` dan angka di `APP_ORIGIN` ke nomor yang sama, misalnya `3001`, lalu buka `http://localhost:3001`. |
| Halaman tidak terbuka atau `index.html` tidak ditemukan | Periksa apakah `npm run build` berhasil dan `npm start` masih berjalan. Coba tautan pemeriksaan koneksi di langkah 6. |
| Halaman muncul tetapi permintaan masuk ditolak | Pastikan alamat browser sama persis dengan `APP_ORIGIN`, termasuk port. Gunakan `localhost` secara konsisten. Setelah mengubah `.env`, hentikan server dengan **Ctrl+C** lalu jalankan `npm start` lagi. |

### Kata sandi pengelola hilang atau kedaluwarsa

Jika Anda operator yang berwenang dan sudah memverifikasi pemilik akun, buka Command Prompt di folder utama. Untuk akun awal bernama `pengelola`, jalankan perintah berikut. Sesuaikan alasan dalam tanda kutip dengan kejadian sebenarnya.

```bat
npm run admin -- recover pengelola "Pemulihan akun setelah verifikasi pemilik"
```

Perintah ini mengakhiri semua sesi akun tersebut dan menghasilkan kata sandi sementara baru yang berlaku 24 jam. Ikuti kembali proses masuk di langkah 6. Untuk akun guru atau siswa, pengelola dapat memakai menu **Administrasi > Kelola Akun**.

## Catatan untuk pengembang

### Mode pengembangan dengan dua terminal

Jika Anda ingin tampilan otomatis mengikuti perubahan kode, hentikan `npm start`. Ubah `APP_ORIGIN` menjadi `http://localhost:5173` dan pertahankan `PORT=3000`. Buka dua terminal di folder utama.

| Terminal | Perintah | Fungsi |
| --- | --- | --- |
| Pertama | `npm run dev` | Menjalankan API Express di port 3000 |
| Kedua | `npm run dev:frontend` | Menjalankan Vite di port 5173 dan meneruskan permintaan `/api` ke Express |

Buka [http://localhost:5173](http://localhost:5173). Jika Vite memilih port lain, sesuaikan `APP_ORIGIN` dan mulai ulang Express. Untuk kembali ke satu terminal, hentikan kedua proses, kembalikan `APP_ORIGIN=http://localhost:3000`, lalu ulangi langkah 6. Perintah `npm run preview` hanya menampilkan hasil build frontend.

### Struktur proyek

React dan D3 membaca API Express di `/api/v1`. PostgreSQL menyimpan data akademik, sesi, data sementara impor, dan riwayat perubahan. Untuk produksi, gunakan HTTPS, penyimpanan privat, dan akun basis data dengan hak terbatas. Pisahkan kredensial migrasi serta kunci cadangan dari proses web produksi.

```text
frontend/    React 19, Vite 8, Tailwind 4, D3
backend/     Express, PostgreSQL, migrasi, tes, skrip operator
docs/        Kontrak API, model ancaman, panduan operasi
Dockerfile   Build frontend dan layanan Node non-root
render.yaml  Blueprint aplikasi; database dan storage disiapkan terpisah
```

Halaman aktif memakai `LiveOverview`, `LiveStudent`, `LiveRecords`, `LiveImports`, dan `Accounts`. Kode prototipe lama di `frontend/src/data/` dan halaman lama dipertahankan sebagai referensi perubahan sebelumnya, tidak diimpor oleh aplikasi aktif dan tidak disertakan sebagai sumber mock di image Docker.

### Verifikasi

```sh
npm run lint
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

Untuk tes integrasi, set `TEST_DATABASE_URL` ke PostgreSQL pengujian dengan hak membuat database dan role. Tes membuat basis data sementara lalu menghapusnya. Tanpa variabel tersebut, suite integrasi dilewati; hasil seperti itu belum cukup untuk rilis.

[Panduan operasi](docs/operations.md) mencakup deployment, backup, restore, dan insiden. [Arsitektur dan ancaman](docs/backend-architecture.md) menjelaskan batas kepercayaan, aturan data, dan kontrak D3. OpenAPI tersedia di `/api/v1/openapi.json` setelah masuk, dan salinan repo ada pada [docs/openapi.json](docs/openapi.json).
