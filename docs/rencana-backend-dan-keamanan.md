# Rencana Backend dan Keamanan SIMONAKA

Tanggal dokumentasi: **14 November 2026**. Branch pengerjaan: `dev`.

Dokumen ini merangkum rencana yang disepakati, penerapannya di proyek, dan pekerjaan sebelum produksi. Ini bukan pernyataan bahwa aplikasi sudah siap digunakan dengan data sekolah nyata. Detail bukti pengujian tetap mengikuti dokumen verifikasi yang ditautkan di bagian akhir.

## 1. Tujuan dan ruang lingkup

SIMONAKA membantu SMA Patra Dharma Balikpapan memantau nilai rapor, kehadiran, prestasi, ekstrakurikuler, serta dokumen siswa.

Keputusan versi pertama:

- Satu sekolah, dengan target pengujian 1.500 siswa dan 100 pengguna bersamaan.
- Nilai rapor final per siswa, mata pelajaran, dan semester.
- Tiga role: `management`, `teacher`, dan `student`. Orang tua memakai akun siswa.
- Pengelola mengubah data; guru melihat data; siswa hanya melihat datanya sendiri.
- Login siswa menggunakan NIS dan kata sandi. Pengelola wajib verifikasi dua langkah melalui authenticator.
- Data massal dimasukkan melalui template CSV/Excel sistem.
- Nilai harian, presensi QR, akun orang tua terpisah, dan banyak sekolah berada di luar versi pertama.

## 2. Arsitektur

| Lapisan | Keputusan |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS, D3, lucide-react |
| Backend | Node.js, Express, JavaScript |
| Database | PostgreSQL; target layanan produksi Supabase |
| Berkas | Bucket privat Supabase Storage |
| Validasi/query | Zod dan query berparameter melalui `pg` |
| Impor | PapaParse untuk CSV, ExcelJS untuk XLSX, parsing di worker |
| Paket | npm workspaces dengan folder frontend/backend terpisah |
| Hosting yang direncanakan | Render Node berbayar dan Supabase berbayar |

```text
dashboard-akademik/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── academic/
│   │   │   ├── imports/
│   │   │   ├── analytics/
│   │   │   └── student-records/
│   │   ├── middleware/
│   │   └── db/
│   ├── migrations/
│   ├── scripts/
│   └── tests/
├── docs/
├── Dockerfile
├── render.yaml
└── package.json
```

Pada deployment satu origin, Express menyajikan build React di `/` dan API di `/api/v1`. Saat pengembangan, frontend Vite memakai proxy `/api`. Database hanya diakses backend; kredensial database dan storage tidak dimasukkan ke variabel `VITE_*`.

Lingkungan lokal telah menggunakan PostgreSQL dan data sintetis. Penyediaan layanan cloud, domain, dan konfigurasi produksi merupakan langkah terpisah.

## 3. Model data dan aturan

| Kelompok | Tabel utama |
| --- | --- |
| Identitas | `users`, `students` |
| Periode | `academic_years`, `semesters` |
| Kelas dan riwayat | `classes`, `enrollments` |
| Mata pelajaran | `subjects`, `class_subjects` |
| Nilai | `report_grades` |
| Kehadiran | `attendance_monthly` |
| Pendukung | `achievements`, `extracurriculars`, `extracurricular_memberships`, `document_links`, `files` |
| Operasional | `import_batches`, `import_rows`, `audit_logs`, `sessions`, `recovery_codes`, `data_revision` |

Identitas internal menggunakan UUID; nama kolom menggunakan `snake_case`; NIS, NISN, dan kode memakai teks agar nol di depan tidak hilang.

Aturan yang dipertahankan:

- Kenaikan kelas menambah penempatan pada semester baru, bukan menimpa riwayat.
- Alumni tetap menggunakan identitas siswa yang sama, dengan status `graduated` dan tahun lulus.
- Kode mapel stabil. Perubahan substansi mapel memerlukan kode baru.
- Nilai nol sah. Nilai belum tersedia ditampilkan sebagai `null`, bukan nol.
- Referensi yang sudah digunakan dinonaktifkan; tidak dihapus beserta riwayatnya.
- Semester terkunci menolak perubahan data terkait. Pembukaan kembali masuk audit.
- Foreign key, unique constraint, check constraint, dan trigger menjaga konsistensi data.

Migrasi saat dokumentasi ini dibuat: `001_initial.sql` sampai `006_subject_history.sql`. Model analitik menggunakan view `student_metrics`.

## 4. Template dan alur impor

| Jenis | Kolom template |
| --- | --- |
| Siswa | `nis,nama_lengkap,nisn,jenis_kelamin,nama_orang_tua` |
| Penempatan | `nis,tahun_ajaran,semester,kode_kelas` |
| Mapel | `kode_mapel,nama_mapel,kategori` |
| Mapel kelas | `tahun_ajaran,semester,kode_kelas,kode_mapel` |
| Nilai | `nis,tahun_ajaran,semester,kode_kelas,kode_mapel,nilai` |
| Kehadiran | `nis,tahun_ajaran,semester,kode_kelas,bulan,hari_efektif,hadir,izin,sakit,alpa` |

Contoh format nilai, bukan data siswa nyata:

```csv
nis,tahun_ajaran,semester,kode_kelas,kode_mapel,nilai
20240001,2025/2026,ganjil,X-1,MAT,85
20240001,2025/2026,ganjil,X-1,BIND,88
```

CSV memakai UTF-8 dan delimiter koma. XLSX memakai sheet `Data`, dengan petunjuk dan referensi kode pada template unduhan. Bulan ditulis `YYYY-MM`; desimal memakai titik. Nilai harus 0–100; kehadiran berupa bilangan bulat nonnegatif dan jumlah status harus sama dengan hari efektif.

Alur penyimpanan:

1. Pilih jenis data dan unduh template.
2. Unggah berkas; server memvalidasi isi dan referensinya.
3. Simpan staging dan tampilkan baris baru, berubah, tetap, atau error.
4. Pengelola memeriksa pratinjau dan mengonfirmasi.
5. Server memvalidasi ulang, memeriksa revision/konflik, dan melakukan commit satu transaksi.
6. Audit dicatat; dashboard membaca data terbaru.

Tidak ada penyimpanan sebagian jika terdapat error. Upsert memakai kunci unik, dan baris database yang tidak dicantumkan dalam file tidak dihapus. Commit memakai idempotency key untuk retry/klik ganda. Staging berlaku 24 jam.

**Keputusan implementasi terkait nilai kosong:** baris impor dengan nilai kosong ditolak sebagai data tidak lengkap. Mapel yang belum memiliki baris nilai tetap dilaporkan sebagai `null`; sistem tidak mengubah kosong menjadi nol.

Pengamanan berkas impor:

- Maksimal 5 MB, 10.000 baris, 10 sheet, dan 100 kolom.
- Hasil ekstraksi XLSX maksimal 50 MB; worker dibatasi 30 detik.
- Tolak XLS/XLSM, macro, workbook terenkripsi, formula pada data, dan external workbook links.
- Tidak menjalankan formula atau mengikuti tautan spreadsheet.
- Ekspor/laporan CSV mengamankan sel yang dapat ditafsirkan sebagai formula.
- Satu proses impor aktif per akun dan dua per aplikasi pada konfigurasi awal.

## 5. API dan kontrak visualisasi D3

Kelompok endpoint mencakup autentikasi, akun, master akademik, siswa, impor, analitik, prestasi, ekstrakurikuler, dokumen, file, dan audit. Kontrak request/response, role, pagination, serta error tersedia di [OpenAPI](openapi.json).

Backend menjadi sumber perhitungan:

- Rata-rata siswa berasal dari nilai mapel yang tersedia.
- Rata-rata kelas/sekolah berasal dari rata-rata siswa yang mempunyai nilai.
- Kehadiran dihitung dari total hadir dibagi total hari efektif.
- Pembulatan dilakukan pada hasil akhir.
- Riwayat kelas mengikuti penempatan pada semester terkait.
- Ambang monitoring tetap nilai <70/78 atau kehadiran <75%/85%.
- Status monitoring `null` jika mapel wajib belum lengkap atau kehadiran belum tersedia.

Respons menyertakan jumlah mapel tercatat/diharapkan dan bulan kehadiran. Detail siswa juga menyediakan `attendance_summary` untuk diagram kehadiran. API mendukung filter status, pencarian, sorting dengan allowlist, dan pagination.

D3 mengatur tampilan dan interaksi. Data kosong tetap `null`; `.defined(...)` memutus garis pada periode kosong. Tren mapel hanya menghubungkan kode yang sama. Tooltip memakai teks/DOM, tidak menyisipkan label impor sebagai HTML. Frontend menangani loading, error, kondisi kosong, pembatalan request lama, resize, dan cleanup listener.

## 6. Identitas, sesi, dan otorisasi

| Area | Rencana yang diterapkan |
| --- | --- |
| Kata sandi | Argon2id, minimum 15 dan maksimum 128 karakter; parameter awal 19 MiB, dua iterasi, parallelism satu |
| Akun baru | Tidak ada registrasi publik; password sementara acak, maksimal 24 jam, wajib diganti |
| MFA pengelola | TOTP sebelum memperoleh sesi penuh; challenge lima menit dan maksimal lima percobaan; replay ditolak |
| Secret MFA | Enkripsi backend, kunci melalui environment |
| Recovery | Sepuluh kode sekali pakai, ditampilkan sekali dan disimpan sebagai hash |
| Cookie produksi | `__Host-simonaka_session`, HttpOnly, Secure, SameSite=Lax, Path=/, tanpa Domain |
| Sesi | PostgreSQL; idle 30 menit, umur maksimum delapan jam; bukan token di localStorage |
| Pencabutan | Logout, perubahan/reset password, penonaktifan, perubahan role, dan reset MFA mencabut sesi |
| Reset akun | Pengelola perlu autentikasi ulang yang masih berlaku lima menit |

Reset password tidak otomatis menghapus MFA. Kehilangan seluruh faktor pemulihan ditangani operator melalui verifikasi sekolah dan perintah administratif yang diaudit, bukan bypass publik.

Endpoint memeriksa sesi, role, dan kepemilikan objek. Siswa dibatasi oleh `student_id` sesi; UUID dari request bukan bukti kepemilikan. Guru tidak dapat memutasi data melalui API. Validasi hanya menerima field yang diizinkan.

Role database runtime dipisahkan dari role migrasi. Schema aplikasi `app` tidak boleh diekspos ke Data API publik Supabase. Kredensial database dan service key storage hanya berada di backend.

## 7. Perlindungan web dan dokumen

- Query SQL memakai parameter; nama kolom sorting berasal dari allowlist.
- Mutasi memerlukan CSRF token terikat sesi dan origin yang sesuai. SameSite merupakan lapisan tambahan.
- Produksi memakai satu origin tanpa membuka CORS lintas origin.
- Helmet/CSP membatasi sumber script, iframe, objek, dan framing. Kelonggaran inline style untuk D3 tidak diterapkan pada script.
- HTTPS wajib saat produksi; CSP diuji report-only di staging sebelum ditegakkan.
- API privat menggunakan `Cache-Control: no-store`; data akademik tidak disimpan di localStorage atau service worker.
- Font disajikan dari aplikasi. Error tidak mengungkap stack trace, SQL, atau secret.

Sertifikat disimpan dalam bucket privat. Format awal PDF/JPEG/PNG/WebP, maksimal 1 MB, dengan pemeriksaan signature, struktur, serta normalisasi gambar. Nama objek memakai UUID. PDF dilayani dari origin storage terpisah. URL akses sementara maksimal lima menit hanya diterbitkan setelah pemeriksaan akses.

Tautan Drive hanya menerima bentuk HTTPS yang didukung validator. Backend tidak mengunduh URL arbitrer. Izin Drive tetap dikelola sekolah; menampilkan tautan dalam dashboard tidak menjadikan berkas publik sebagai privat. Penghapusan catatan menghentikan penerbitan URL baru; URL sementara yang sudah terbit dapat bertahan sampai kedaluwarsa.

## 8. Trafik, audit, dan pemulihan

| Permintaan | Batas awal |
| --- | --- |
| Login gagal per akun | Lima dalam 15 menit |
| Login per IP | 100 dalam 15 menit |
| Baca API | 120 per menit per sesi |
| Mutasi | 30 per menit per sesi |
| Unggah | Lima per sepuluh menit per akun |

Counter disimpan server; respons pembatasan menggunakan HTTP 429 dan `Retry-After`. `trust proxy` harus sesuai hosting. Pagination maksimal 100 baris dan JSON umum maksimal 256 KB. Batas perlu dikalibrasi pada jaringan sekolah.

Audit mencakup autentikasi, MFA/pemulihan, perubahan akun/data, impor, semester terkunci, dan akses dokumen. Password, OTP, cookie, secret, signed URL, serta isi spreadsheet lengkap tidak dicatat. Hak runtime atas audit dibatasi insert/select. Retensi awal log keamanan 90 hari dan audit perubahan dua tahun; arsip akademik mengikuti kebijakan sekolah.

Backup database dan objek sertifikat dilakukan terpisah, karena dump database tidak memuat isi Storage. Target awal RPO 24 jam dan RTO delapan jam harus dibuktikan melalui latihan restore. Skrip backup/restore tersedia; keberadaannya tidak berarti penjadwalan cloud dan latihan storage produksi telah selesai.

Prosedur insiden: nonaktifkan akun, cabut sesi, hentikan impor bila perlu, pertahankan bukti, rotasi secret terdampak, pulihkan ke lingkungan terpisah, lalu verifikasi sebelum membuka layanan. Instruksi operasional tersedia di [operations.md](operations.md).

## 9. Tahapan dan status penerapan

| Tahap | Status saat dokumentasi |
| --- | --- |
| Fondasi | Folder/workspaces terpisah, migrasi, kontrak API dan model ancaman tersedia |
| Identitas | Login, sesi PostgreSQL, MFA, recovery dan middleware akses diterapkan |
| Data | Master akademik, impor transaksional, validasi dan audit diterapkan |
| Dashboard | API analitik dan chart D3 terhubung; status/null dan pembatalan request ditangani |
| Pendukung | Prestasi, ekstrakurikuler, dokumen Drive dan integrasi storage privat tersedia |
| Pengamanan produksi | Konfigurasi Docker, Render, CI, header, rate limit dan skrip pemulihan tersedia; masih perlu verifikasi lingkungan cloud |
| Penerimaan | Pengujian lokal sintetis sudah dilakukan; penerimaan sekolah, ZAP staging dan pemulihan storage nyata belum dinyatakan selesai |

Penyempurnaan UI setelah integrasi:

- Ringkasan, Monitoring, Prestasi, Dokumen, Impor, dan Dashboard Saya siswa/orang tua disesuaikan dengan desain sebelumnya tanpa mengaktifkan mock frontend.
- Impor memakai empat langkah; Dokumen memakai kartu E-Ijazah/TKA dan pemilih kelas/angkatan alumni.
- Pesan berhasil mengganti password memakai warna hijau.
- Menu Akun/Keluar berada dalam dropdown nama/role di navbar; profil bawah sidebar dihapus.
- Data dummy 50 siswa tersedia untuk pengembangan lokal. Kredensial lokal tidak dicantumkan dalam dokumentasi ini.

## 10. Pengujian dan syarat rilis

Pemeriksaan lokal terbaru dalam sesi pengerjaan: **18 tes backend lulus**, build berhasil, lint tanpa error dengan tujuh warning lama. Smoke browser dilakukan menggunakan data sintetis terpisah untuk alur yang berubah, termasuk peran, impor, dokumen, dashboard siswa, dropdown akun, dan logout. Tampilan diperiksa pada lebar 360, 768, dan 1440 piksel. Bukti ini bukan sertifikasi keamanan maupun hasil pengujian produksi.

Sebelum rilis, pastikan:

- Siswa A tidak dapat mengakses profil, nilai, prestasi, dokumen, atau file siswa B.
- Guru tidak dapat mengubah data; pengelola tanpa MFA tidak dapat membuka API akademik.
- OTP replay/kedaluwarsa dan recovery yang sudah dipakai ditolak; pencabutan sesi bekerja.
- CSRF, XSS D3, SQL injection, field tambahan, formula spreadsheet, dan berkas palsu ditangani.
- Impor error tidak tersimpan sebagian; commit bersamaan/retry dan konflik revision aman.
- Agregasi cocok dengan hitungan manual; nol/null dan riwayat kelas tetap benar.
- Uji beban 1.500 siswa, enam semester, 20 mapel, dan 100 pengguna dijalankan pada lingkungan representatif; target awal p95 API baca di bawah dua detik.
- OWASP ZAP dijalankan pada staging sintetis; active scan produksi memerlukan jadwal serta persetujuan sekolah.
- Restore database dan sertifikat berhasil di lingkungan terpisah, termasuk pengukuran RPO/RTO.
- Domain, billing, secret, monitoring, backup terjadwal dan akses pemulihan dimiliki/dikelola sekolah.

Rilis diblokir jika terdapat akses lintas siswa, bypass role/MFA, XSS, SQL injection, unggahan yang dapat dieksekusi, secret terekspos, atau pemulihan yang belum terbukti.

## 11. Dokumen dan perintah terkait

- [Arsitektur dan model ancaman](backend-architecture.md)
- [Kontrak API OpenAPI](openapi.json)
- [Hasil verifikasi backend awal dan batas pengujian](backend-verification.md)
- [Pemulihan tampilan dan verifikasi lanjutan](ui-regression-review.md)
- [Operasional, deployment, backup, restore dan insiden](operations.md)
- [Data dummy lokal](local-dummy-data.md)

```sh
npm run dev              # backend pengembangan
npm run dev:frontend     # frontend Vite, terminal terpisah
npm run migrate          # migrasi dengan konfigurasi operator
npm run lint
npm test                 # integrasi memerlukan TEST_DATABASE_URL
npm run build
npm run verify:bundle
npm run docs:api         # regenerasi kontrak OpenAPI
```

Dokumen verifikasi awal merupakan catatan pada waktu pengujiannya; jumlah tes dan tampilan dapat bertambah pada pekerjaan berikutnya. Perbarui dokumen ini saat keputusan arsitektur, batas keamanan, atau status rilis berubah.
