# Backend SIMONAKA

## Batas sistem

Satu sekolah, tiga peran: `management`, `teacher`, `student`. Orang tua menggunakan akun siswa. Nilai rapor final disimpan per siswa, mapel, semester; nilai harian dan presensi QR belum termasuk.

Browser berkomunikasi dengan `/api/v1` pada origin yang sama. Express menyajikan `frontend/dist`. Vite mem-proxy `/api` saat development. Browser tidak mendapat kredensial database maupun service key Supabase. Schema PostgreSQL `app` harus tetap di luar daftar schema yang diekspos Data API Supabase.

Migrasi menggunakan akun pemilik schema dari proses operator terpisah. Runtime diberi CRUD tabel operasional, tetapi hanya INSERT/SELECT pada audit. Fungsi retensi `clean_operational_data` mempunyai hak terbatas melalui `SECURITY DEFINER` dan search path tetap. Secret migrasi/backup dilarang pada proses web produksi.

## Data dan invariannya

| Data | Kunci dan aturan |
| --- | --- |
| students/users | UUID internal, NIS/NISN teks; siswa terkait maksimal satu akun; tidak ada registrasi publik |
| academic_years/semesters | Tahun dan semester mempunyai tanggal; semester harus di dalam tahun; semester terkunci menolak mutasi data terkait |
| classes/enrollments | Kelas per tahun; penempatan unik siswa-semester; perubahan dengan data nilai/kehadiran ditolak |
| subjects/class_subjects | Kode mapel stabil; hubungan kelas-semester-mapel unik; ganti substansi memakai kode baru |
| report_grades | Unik siswa-semester-mapel; angka 0 sampai 100; mapel mengikuti rapor siswa |
| attendance_semester | Satu rekap per siswa dan semester. Total hari berasal dari hadir, sakit, alpa, dan izin. |
| attendance_monthly | Unik siswa-semester-bulan; bulan dalam semester; status nonnegatif dan jumlah sama dengan hari efektif |
| achievements | Kategori harus sesuai jenis; sertifikat milik siswa terkait; unggahan dan Drive tidak dipakai bersamaan |
| extracurricular_memberships | Ekstrakurikuler, siswa, tahun ajaran, peran, status; riwayat tidak menimpa tahun sebelumnya |
| document_links/files | Metadata terpisah dari objek privat; tautan Drive tervalidasi; akses URL diperiksa kembali |
| import_batches/import_rows | Staging 24 jam, pratinjau perubahan, revision global, idempotency key, transaksi seluruh file |
| sessions/audit_logs | Hash token sesi, waktu konfirmasi kata sandi, audit perubahan per field |

Siswa yang lulus tetap memakai ID yang sama. Referensi dinonaktifkan melalui `active`; formulir master tidak menyediakan hapus berantai. Mengunci/membuka semester dicatat sebagai perubahan field `locked` dalam audit.

## Impor

Workbook `academic` menggunakan periode pada Petunjuk dan tiga sheet isian yang dapat diunggah bersama. Penempatan kelas diproses sebelum nilai dan kehadiran. Validasi memakai savepoint transaksi sehingga referensi baru antar-sheet dapat diuji tanpa menyimpan perubahan. Impor `alumni` mencocokkan NIS, memperbarui tahun lulus, dan dapat membuat identitas alumni arsip.

Pengelola dapat mengunduh template Akademik per Semester (XLSX) dan Alumni (CSV atau XLSX). CSV UTF-8 menggunakan koma. XLSX alumni menggunakan sheet Data. NIS dan kode berformat teks. Nilai nol diterima dan nilai kosong pada baris rapor ditolak. Baris yang tidak dikirim tetap tersimpan.

Upload maksimal 5 MB; parser worker mempunyai batas 30 detik dan heap 256 MB. Inspeksi ZIP menghitung ukuran hasil ekstraksi maksimal 50 MB. Maksimal 10 sheet, 100 kolom, 10.000 baris; formula pada sheet isian, workbook eksternal, macro, format XLS/XLSM dan enkripsi ditolak. Berkas berada dalam memori sementara, tidak disimpan di web root. Satu proses impor per akun, dua per aplikasi; heartbeat membedakan proses aktif dari proses mati.

Commit mengunci revision, memastikan preview masih sesuai, memvalidasi ulang referensi, lalu melakukan upsert seluruh baris dalam satu transaksi. Dua commit dengan key sama mengembalikan hasil sama. Konflik global revision sengaja konservatif: perubahan master yang tidak terkait pun dapat meminta preview ulang. Status `unchanged` membandingkan nilai numerik, bukan format desimal teks.

## Kontrak analitik dan D3

`/analytics/overview` menerima semester, kelas opsional, dan tingkat opsional. Rata-rata sekolah/kelas adalah rata-rata dari rata-rata siswa yang memiliki nilai. Kehadiran memakai rekap semester jika tersedia, lalu memakai agregat bulanan untuk siswa tanpa rekap semester. Persentase dihitung dari jumlah hadir dibagi total hari tercatat dan pembulatan satu desimal dilakukan setelah agregasi.

`/analytics/students` memiliki pagination, pencarian nama/NIS, filter kelas dan tingkat. `student_metrics` memuat jumlah mapel tercatat, jumlah bulan, nilai, rasio kehadiran, serta status. Ambang monitoring tetap nilai <70/78 atau hadir <75%/85%. Ketiadaan nilai rapor atau persentase kehadiran menghasilkan status `null`.

`/analytics/students/:id` mengembalikan `student`, `summary`, `series`, `subjects`, `attendance`, dan `subject_series`. Tiap periode menggunakan kelas pada semester tersebut. Semester tanpa data tetap hadir sebagai titik `null`; D3 `.defined(...)` memutus garis/area. Tren mapel difilter melalui kode yang sama. Angka API dikonversi dari numeric PostgreSQL menjadi number JSON; NIS tetap string.

Cache server analitik hidup paling lama 15 detik, maksimum 200 entri, dan menggabungkan request bersamaan. Kunci mencakup role/pemilik siswa, URL filter, serta revision database. Semua mutasi data API menaikkan revision. Perubahan SQL langsung oleh operator harus menaikkan revision atau me-restart aplikasi; jangan mengedit data sekolah melalui SQL sebagai alur sehari-hari.

Frontend menggunakan `AbortController`, mengabaikan respons filter lama, serta menampilkan loading/error/kosong. Tooltip membuat DOM menggunakan `.text()`. Tabel menyediakan alternatif baca terhadap chart. Data akademik dan token tidak disimpan di localStorage/service worker; logout menghapus state sesi dan melepaskan halaman privat.

## Model ancaman

| Ancaman | Kontrol | Bukti/keperluan lanjutan |
| --- | --- | --- |
| Siswa mengganti UUID | Pemeriksaan pemilik dari sesi pada profil, analitik, dokumen dan file | Tes lintas siswa |
| Guru mengirim mutasi langsung | Middleware management pada semua mutasi data | Tes API tanpa mengandalkan tombol |
| Akses pengelola | Kata sandi, pembatasan percobaan masuk, konfirmasi kata sandi sebelum perubahan akun | Tes login, kedaluwarsa verifikasi, dan sesi |
| Brute force | Counter DB per akun/IP/sesi; respons 429 | Tes rate login; kalibrasi NAT sekolah |
| CSRF | Origin tepat dan token acak terikat sesi; SameSite tambahan | Tes tanpa token dan origin lain |
| SQL injection | Parameter nilai dan nama tabel/kolom dari allowlist kode | Tes pencarian berisi SQL |
| XSS impor | React escaping, tooltip D3 text, CSP script origin sendiri | Uji browser label HTML dan ZAP staging |
| ZIP bomb/berkas palsu | Batas byte hasil ekstraksi, worker, signature, decode ulang gambar | Tes parser dan jenis palsu |
| SSRF | Backend tidak mengunduh URL pengguna; hanya host storage konfigurasi | Validator Drive dan pemeriksaan URL hasil storage |
| Bocor kredensial/log | Rahasia backend, redaksi error, audit tanpa password/OTP/token | CI gitleaks; pemeriksaan konfigurasi hosting |
| Kehilangan DB/storage | Backup terenkripsi mencakup dump dan objek terpisah | Restore DB lokal; objek nyata masih wajib diuji |

Argon2id menggunakan 19 MiB, dua iterasi, parallelism satu, sesuai [panduan OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Uji waktu hashing pada kapasitas server sebenarnya. Cookie produksi `__Host-simonaka_session` memakai Secure, HttpOnly, Path=/, SameSite=Lax, tanpa Domain. Idle 30 menit, umur maksimum delapan jam.

Gambar dinormalisasi maksimal 16 juta piksel dan 1 MB. PDF harus bisa diparse, maksimal 100 halaman, dan disajikan melalui origin storage terpisah. URL privat hidup 300 detik. Menghapus catatan menghentikan penerbitan baru, tetapi URL lama tetap berlaku hingga kedaluwarsa. Sifat ini sesuai [dokumentasi signed URL Supabase](https://supabase.com/docs/guides/storage/serving/downloads).
