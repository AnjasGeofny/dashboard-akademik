# Operasi SIMONAKA

## Deployment sekolah

1. Buat environment Railway staging dan produksi terpisah; staging hanya data sintetis. Pilih region berdekatan dengan hosting aplikasi. Sekolah memiliki domain, billing, dan akses pemulihan layanan.
2. Buat bucket `certificates` privat, batas objek 1 MB, MIME PDF/JPEG/PNG/WebP. Jangan memasang policy publik. Kredensial S3 hanya dipakai backend dan operator backup.
3. Buat role login runtime `simonaka_app` tanpa superuser/bypass RLS/create role/create database. Gunakan SSL koneksi database produksi yang memverifikasi sertifikat. URL direct/session pooler dipakai operator/migrasi; jangan memakai transaction pooler untuk pg_dump dengan snapshot.
4. Dari terminal operator atau job rilis terisolasi, isi `MIGRATION_DATABASE_URL`, jalankan `npm run migrate` dan `node backend/src/db/grant-runtime.js`. Role dapat diganti dengan `RUNTIME_DB_ROLE`. Setelah migrasi baru, jalankan grant lagi. Credential pemilik schema tidak dipasang pada web service.
5. Buat pengelola awal melalui perintah `npm run admin -- create username "nomor tiket dan verifikasi sekolah"`. Sampaikan password sementara secara privat. Tidak ada password default berbasis NIS.
6. Deploy image dari `Dockerfile` ke layanan backend Railway. Isi `DATABASE_URL` runtime, `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `APP_ORIGIN=https://subdomain.sekolah`, `NODE_ENV=production`. Jangan memasang `MIGRATION_DATABASE_URL` atau `BACKUP_ENCRYPTION_KEY` pada proses web.
7. `TRUST_PROXY=1` hanya benar bila tepat satu proxy terpercaya berdiri di depan Node. Jangan mengekspos port Node langsung ke internet dengan konfigurasi tersebut. HTTPS wajib pada edge. Kesehatan aplikasi diperiksa lewat `/api/health`.
8. Uji CSP dengan `CSP_REPORT_ONLY=true` di staging; periksa console browser saat chart, Drive, dan storage dipakai. Setelah origin benar, gunakan `false` dan pastikan HSTS sesuai domain. Produksi tidak membuka CORS lintas origin.
9. Jalankan seluruh kriteria rilis di [catatan verifikasi](backend-verification.md). Jangan menggunakan data nyata sebelum kontrol kritis dan restore terbukti.

Migrasi sengaja tidak berada dalam `preDeployCommand` web agar credential pemilik schema tidak bertahan pada runtime.

Untuk peningkatan dari versi dengan Authenticator, hentikan proses web versi lama, jalankan `npm run migrate` dengan kredensial migrasi, lalu jalankan versi baru. Migrasi 010 membuang data pendaftaran dan kode pemulihan serta mengakhiri sesi yang sedang menunggu kode. Akun lama masuk dengan kata sandi yang sama. Hapus pengaturan `MFA_ENCRYPTION_KEY` dari konfigurasi runtime setelah peningkatan berhasil.

## Akun dan pemulihan

Pengelola mengonfirmasi kata sandi sebelum membuat atau mengubah akun. Verifikasi berlaku lima menit. Saat waktunya habis, masukkan kata sandi kembali untuk melanjutkan formulir. Perubahan kata sandi dan penonaktifan akun mencabut sesi akun tersebut.

Untuk memulihkan akun pengelola, operator memverifikasi identitas melalui sekolah, mencatat nomor tiket, lalu menjalankan perintah berikut.

```sh
npm run admin -- recover username "nomor tiket, petugas, dan alasan verifikasi sekolah"
```

Perintah operator menerbitkan kata sandi sementara dan mencabut sesi pengelola. Sistem mencatat pemulihan dalam audit. Simpan kata sandi di luar tiket dan log. Aktifkan kembali akun yang nonaktif hanya setelah pemeriksaan sekolah.

## Backup dan restore

Untuk mengaktifkan unduhan akun awal dari riwayat impor, isi `IMPORT_ACCOUNTS_ENCRYPTION_KEY` di backend dengan 32 byte acak dalam format heksadesimal. File akun tersimpan dalam bentuk terenkripsi sampai riwayat impornya dihapus. Pengelola yang menjalankan impor perlu memverifikasi kata sandinya sebelum mengunduh dari riwayat. Simpan kunci di pengelola rahasia dan gunakan kunci yang sama saat memulihkan aplikasi dari backup.

Jalankan harian dalam job terpisah. Sediakan PostgreSQL CLI seversi dengan server. Pada Windows, set `PG_DUMP`/`PG_RESTORE` ke path executable bila tidak ada di PATH. Gunakan credential operator backup, `BACKUP_DATABASE_URL`, konfigurasi storage sumber, serta `BACKUP_ENCRYPTION_KEY` base64 32 byte yang disimpan terpisah dari hasil backup.

```sh
node backend/scripts/backup.js create backups
```

Hasil ada dalam subfolder timestamp: dump database terenkripsi, objek terenkripsi per UUID, dan `manifest.enc`. Manifest hanya ditulis setelah dump dan semua objek selesai. Hanya backup dengan manifest yang dianggap lengkap. Pindahkan backup ke penyimpanan privat berbeda akun/lokasi, dengan retensi dan enkripsi yang disetujui sekolah. Jadwal harus memberi alarm saat gagal; contoh command ini belum membuat penjadwalan cloud.

Dump memakai snapshot PostgreSQL yang sama dengan daftar metadata objek. Objek tidak ditimpa oleh aplikasi karena nama UUID; catatan yang dihapus tidak langsung menghapus objek fisik. Retensi objek fisik perlu kebijakan arsip sekolah. Cadangkan objek Railway Bucket bersama dump PostgreSQL.

Untuk latihan pemulihan, siapkan database **kosong** dan bucket privat tujuan **terpisah**. Set `RESTORE_DATABASE_URL`, `RESTORE_S3_ENDPOINT`, `RESTORE_S3_BUCKET`, `RESTORE_S3_REGION`, `RESTORE_S3_ACCESS_KEY_ID`, `RESTORE_S3_SECRET_ACCESS_KEY`, `ALLOW_RESTORE=true`, serta kunci backup yang sama. Jalankan:

```sh
node backend/scripts/backup.js restore backups/TIMESTAMP
```

Skrip menolak tujuan yang sudah memiliki tabel schema `app`, memverifikasi enkripsi seluruh objek sebelum memulihkan database, memulihkan objek ke konfigurasi tujuan, dan menghapus sesi/rate counter lama. Jalankan migrasi yang belum diterapkan dan grant runtime menggunakan koneksi tujuan. Jangan membuka layanan jika restore salah satu objek gagal.

Bandingkan jumlah siswa, nilai, kehadiran, prestasi, metadata file, jumlah objek, serta unduh sampel melalui akun siswa/guru yang diizinkan. Catat waktu dan hasil: target kehilangan data maksimum 24 jam, pemulihan delapan jam. Target baru sah setelah dibuktikan dengan ukuran data dan storage sekolah.

## Retensi dan insiden

Runtime membersihkan sesi/rate yang kedaluwarsa dan staging setiap jam. Default log keamanan 90 hari, audit perubahan dua tahun. Catatan akademik tidak dihapus otomatis. Ubah retensi melalui migrasi yang direview, bukan request browser. Audit dapat dibaca pengelola lewat `/api/v1/audit-logs` dengan pagination.

Saat insiden: nonaktifkan akun terdampak dan cabut sesi; set `ALLOW_IMPORTS=false` jika jalur impor perlu dihentikan; simpan audit dan bukti secara terbatas; identifikasi serta rotasi secret yang terpapar; pulihkan ke lingkungan terpisah; verifikasi akses/objek; baru buka layanan lagi. Hindari memasukkan SQL, isi spreadsheet penuh, signed URL, cookie, atau password ke log insiden.

Batas trafik dapat disetel melalui `RATE_LOGIN_ACCOUNT`, `RATE_LOGIN_IP`, `RATE_API_READ`, `RATE_API_WRITE`, `RATE_UPLOAD`, dan `RATE_CSRF`; interval tetap 15 menit login/CSRF, satu menit API, sepuluh menit unggahan. Mulai dari `.env.example` dan kalibrasi dengan NAT sekolah, bukan menaikkan batas tanpa uji.

## Uji staging

CI menjalankan lint, tes PostgreSQL, build, audit dependensi, dan secret scan. Chrome smoke lokal dijalankan lewat `backend/scripts/browser-smoke.js` dengan database sintetis dari `seed-synthetic.js`; seeding hanya menerima nama database berakhiran `_test` dan `ALLOW_SYNTHETIC_SEED=true`.

Uji beban: set `DATABASE_URL` ke database kosong berakhiran `_test` dengan migrasi, `ALLOW_SYNTHETIC_SEED=true`, kemudian `node backend/scripts/load-test.js`. Skrip menyiapkan 1.500 siswa, enam semester, 20 mapel dan 100 sesi. Untuk mengulang tanpa menambah fixture, set `LOAD_SEED=false`. Uji ini memulai app sendiri, tidak menargetkan sekolah/produksi.

OWASP ZAP harus dijalankan pada staging dengan data sintetis. Gunakan browser yang diproxy ZAP untuk login tiap role; sertakan CSRF melalui script autentikasi/replacer yang menjaga sesi. Impor OpenAPI setelah login, batasi scope origin staging dan kecualikan layanan Drive/storage pihak ketiga. Jalankan passive scan lalu active scan sesuai jadwal staging. Verifikasi manual temuan false positive dan simpan laporan serta versi scanner. Jangan aktif-scan produksi tanpa jadwal dan persetujuan sekolah. Container Docker/ZAP tidak dijalankan dalam pengujian lokal yang dicatat saat ini.
