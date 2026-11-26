# Hasil verifikasi backend

Tanggal: 13 November 2026. Lingkungan: Windows, Node 22.14, PostgreSQL 17 lokal pada port terpisah, Chrome headless. Semua data pengujian sintetis. Tidak ada deployment atau pengujian terhadap data sekolah.

## Bukti yang tersedia

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lulus tanpa error; tujuh warning: Fast Refresh export komponen/context dan variabel prototipe lama |
| `npm test` dengan `TEST_DATABASE_URL` | 17 tes lulus, 0 gagal, 0 dilewati |
| `npm run build` | Lulus; bundle JavaScript sekitar 390 KB, gzip 123 KB |
| `npm run verify:bundle` | Tidak ditemukan akun demo atau penggunaan localStorage/sessionStorage dalam bundle aktif |
| `npm audit --omit=dev --audit-level=high` | 0 kerentanan pada dependensi yang diperiksa |
| Gitleaks 8.24.3, `detect --no-git --redact` | Tidak ada temuan pada source; hasil `.local/gitleaks-report.json` |
| Chrome, tiga role | Login/MFA, monitoring, detail siswa, prestasi, ekstrakurikuler, master, akun, logout berhasil; tidak ada exception browser |
| Interaksi data lewat browser | Pengelola membuat keikutsertaan Pramuka, mengubah peran menjadi Ketua; guru/siswa membaca hasil; impor nilai CSV dipratinjau lalu di-commit |
| XSS tooltip | Nama mapel berisi `<img src=x onerror=alert(1)>` tampil sebagai teks; tooltip tidak membuat elemen `img` |
| Responsivitas | Lebar 360, 768, 1440; tidak ada overflow dokumen. Tabel boleh digulir di dalam container |
| Beban lokal | 1.500 siswa, 6 semester, 20 mapel, 180.000 nilai; 100 sesi, 300 request, 0 gagal, p95 508 ms |
| Backup/restore database | Dump AES-GCM dibuat, dipulihkan ke database kosong terpisah: 1 siswa, 1 nilai, 1 keikutsertaan; sesi hasil restore 0 |
| `git diff --check` | Tidak ada kesalahan whitespace |

Suite integrasi memakai role runtime terbatas, bukan mengasumsikan izin dari UI. Skenario mencakup siswa A versus B, guru menulis API, MFA wajib, replay TOTP/recovery, challenge habis/lima percobaan, CSRF/origin, mass assignment, input SQL, hak audit, file privat, commit bersamaan/idempotensi, preview stale, nol/nilai kosong, agregasi/null, semester terkunci, password sementara, autentikasi ulang, perubahan role, cookie produksi, rate login, idle/expiry, logout, dan penonaktifan.

Tes parser meliputi formula XLSX, format palsu, batas ekstraksi ZIP, jumlah sheet/baris, normalisasi gambar dan signature, NIS nol awal, serta escaping teks formula pada ekspor. Tes URL file memalsukan respons layanan storage HTTPS secara terkontrol; ini membuktikan pemeriksaan kepemilikan dan TTL request, **bukan** konfigurasi bucket Supabase nyata.

Laporan Gitleaks tidak mencakup riwayat Git. Dependensi, build, backup, dan `.local` dikecualikan. Konstanta nama penyimpanan prototipe `simonaka-achievements-v2` dikecualikan secara tepat setelah diperiksa sebagai false positive, tanpa mengecualikan file source/test secara keseluruhan. Kredensial sementara operator memang tampil sekali di terminal; jangan merekam terminal tersebut ke log bersama.

Uji beban adalah burst tiga endpoint analitik pada semester yang sama, dengan cache server aktif dan database lokal. Ini bukan uji durasi panjang, distribusi filter acak, konkurensi unggahan, atau jaminan p95 hosting. Pengukuran sebelum perbaikan cache pernah melewati dua detik; hasil final harus diukur kembali di staging.

Backup lokal belum memiliki objek sertifikat. Pemulihan database dan enkripsinya terbukti untuk fixture kecil; pemulihan objek, target RPO 24 jam/RTO delapan jam pada ukuran sekolah, serta penjadwalan backup cloud belum terbukti.

## Menjalankan ulang

- Tes API: set `TEST_DATABASE_URL`, lalu `npm test`.
- Browser: migrasi database berakhiran `_test`, set `ALLOW_SYNTHETIC_SEED=true`, jalankan `seed-synthetic.js`; jalankan server build pada localhost dan `browser-smoke.js`. Seed mengatur ulang akun sintetis dan keikutsertaan fixture agar tes dapat diulang. Jangan jalankan ke data sekolah.
- Screenshot lokal: `.local/browser-backend/admin_uji.png`, `guru_uji.png`, `00123.png`, dan `mobile.png`.
- Beban: `backend/scripts/load-test.js`, petunjuk di [operations.md](operations.md).
- Backup: `backend/scripts/backup.js`; hasil latihan ada di `.local/final-backup-check/2026-11-13T04-03-51.865Z`. Kunci latihan tidak untuk produksi.
- OpenAPI: `npm run docs:api` memperbarui `docs/openapi.json` dari schema runtime.

## Syarat sebelum rilis sekolah

Belum dilakukan: build/run container melalui Docker daemon, workflow CI pada runner remote, deployment Render/Supabase, uji bucket privat dan signed URL nyata, restore sertifikat ke storage terpisah, CSP/HTTPS pada domain final, ZAP staging, dan uji pengguna sekolah. Tidak ada klaim sertifikasi keamanan.

Operator perlu mencatat hasil dan penanggung jawab setiap pemeriksaan tersebut. Rilis tetap diblokir bila ada akses lintas siswa, pelanggaran hak akses, XSS/SQL injection, unggahan yang dapat dieksekusi pada origin aplikasi, secret terekspos, atau restore yang gagal/belum terbukti. Panduan langkahnya ada di [operations.md](operations.md).

Pemeriksaan UI dan alasan desain dicatat dalam [laporan integrasi UI](../anti-slop/backend-delivery-2026-11-13.md).
