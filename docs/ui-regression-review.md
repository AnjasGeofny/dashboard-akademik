# Pemeriksaan tampilan setelah integrasi backend

Tanggal: 13 November 2026. Acuan: source sebelum integrasi, termasuk `before-dev`, dan halaman lama yang dipertahankan di `frontend/src/pages/`.

Penyebab perubahan: `App.jsx` dialihkan ke `LiveOverview`, `LiveStudent`, `LiveRecords`, dan `LiveImports`. Halaman pengganti memakai UI yang lebih sederhana, bukan hanya mengganti sumber data. Login juga ditulis ulang sehingga lapisan background yang masih tersedia tidak dirender. Ini perubahan desain yang tidak dibutuhkan oleh integrasi backend.

| Halaman | Perbedaan yang ditemukan | Status pemeriksaan |
| --- | --- | --- |
| Login | Background hilang, logo mengecil, bentuk kartu berubah, toggle password hilang | Dipulihkan menggunakan aset, kartu 460px, susunan logo, warna, dan toggle dari desain sebelumnya. Bantuan akun kembali tersedia |
| Ringkasan | Kartu KPICard berikon menjadi angka sederhana; susunan filter dan ringkasan berbeda | Dipulihkan: tiga KPI berikon, filter periode, grafik per kelas, pemberitahuan dan tabel perhatian |
| Monitoring siswa | Kartu pilih kelas dan alur masuk kelas menjadi dropdown dan tabel langsung | Dipulihkan: kartu kelas, pencarian/status, tabel dengan sorting dan pagination server, navigasi detail |
| Detail/dashboard siswa | Header profil/avatar dan empat KPI menjadi profil teks/tiga angka; susunan chart berubah | Dashboard Saya siswa/orang tua dan detail monitoring staf dipulihkan dengan data API |
| Prestasi/ekstrakurikuler | Pilih kelas, kartu siswa dan kartu prestasi menjadi pencarian/tabel umum | Dipulihkan: kelas/kartu siswa, profil, statistik, tab, kategori, kartu sertifikat dan daftar ekstrakurikuler |
| Dokumen | Alur kelas/angkatan alumni dan kartu E-Ijazah/TKA menjadi pemilih siswa dan tabel | Dipulihkan: banner, tab siswa aktif/alumni, kartu kelas/angkatan, pencarian dan kartu E-Ijazah/TKA dengan penyimpanan server |
| Impor Data | Pilihan template dan langkah unggahan menjadi form sederhana; tab master/akun merupakan fitur backend baru | Dipulihkan: kartu jenis data, empat langkah, dropzone, format kolom, pratinjau, hasil dan riwayat. Tab master/akun tetap tersedia |
| Sidebar/mobile navigation | Komponen lama masih dipakai | Tidak diganti menjadi komponen Live; akses Akun ditambahkan di header |

Pemulihan halaman lain perlu memindahkan markup dan interaksi lama ke data API. Mengaktifkan kembali komponen lama secara langsung akan mengaktifkan impor data mock dan perilaku penyimpanan prototipe. Karena itu, hasil pemeriksaan ini tidak mengklaim seluruh UI sudah sama dengan sebelum integrasi.

## Verifikasi pemulihan login

- PASS background: Chrome memastikan aset `login-bg.png` dimuat dengan ukuran gambar valid. Screenshot desktop ditinjau pada `.local/login-restored-1440.png`.
- PASS responsivitas: tidak ada overflow halaman pada lebar 360, 768, dan 1440; screenshot tiap ukuran tersedia di `.local/login-restored-*.png`.
- PASS kontrol: tampil/sembunyikan password, Bantuan akun, dan Kembali ke login diuji lewat browser, tanpa mengirim percobaan login akun pengguna.
- PASS integrasi: alur API, MFA, kode pemulihan dan ganti password tetap menggunakan handler sebelumnya. Ref menolak submit ganda saat request sedang berjalan.
- PASS build dan lint: build berhasil; lint tanpa error dengan tujuh warning yang sudah tercatat sebelumnya.
- PASS identitas/purpose: aset sekolah yang sudah ada digunakan kembali; navy/vignette memisahkan kartu dari background, bayangan kartu mengikuti desain acuan; Poppins dan token tema dipertahankan. Tidak membuat aset baru.
- PASS isi dan aksesibilitas: label terhubung ke input, tombol native, target tombol minimal 44px, pesan error tetap tersedia. Tidak memasang nomor WhatsApp contoh atau tombol kredensial demo pada login backend.

Batas verifikasi login di atas: akun lokal pengguna tidak digunakan agar tidak menghabiskan percobaan, mengganti MFA, atau mengubah password pengguna.

## Verifikasi Ringkasan, Monitoring, dan Prestasi

- Acuan visual: halaman asli `Overview.jsx`, `StudentMonitoring.jsx`, dan `Achievements.jsx`. Komponen aktif tetap memakai API. Data mock frontend tidak diaktifkan kembali.
- PASS lint tanpa error (tujuh warning lama), build produksi, serta pemeriksaan bundle terhadap akun demo dan penyimpanan browser.
- PASS 17 tes backend, termasuk penambahan pemeriksaan jumlah prestasi/kategori, kepemilikan summary, filter kategori, filter status kosong/Baik/perhatian dan allowlist sorting.
- PASS Chrome pada database uji terpisah dengan 50 siswa sintetis. Login pengelola melalui MFA, guru dan siswa; pencarian yang tidak menghasilkan data; sorting; klik siswa ke detail; kategori kosong/terisi; tab ekstrakurikuler; perubahan peran keikutsertaan oleh pengelola. Tombol mutasi tidak tampil pada guru/siswa.
- PASS responsivitas pada 360, 768, dan 1440 piksel: tidak ada overflow halaman atau exception JavaScript. Tabel dapat digeser di dalam container.
- Screenshot desktop Ringkasan dan Prestasi ditinjau langsung. Artefak lokal: `.local/browser-backend/ringkasan.png`, `monitoring.png`, `pilih-siswa.png`, `prestasi.png`, dan `ekstrakurikuler.png`.
- Identitas sekolah dipertahankan melalui Poppins, token navy/emas, ikon Lucide dan komponen kartu/chart yang sudah ada. Status belum lengkap tetap ditampilkan sebagai keadaan tersendiri.
- Statistik prestasi berasal dari endpoint `/achievements/summary`, pencarian/pagination/filter diproses server. Dokumentasi OpenAPI diperbarui. Hak akses backend tetap diberlakukan.

Batas: ini pemulihan tiga halaman yang diminta, bukan seluruh halaman pada tabel di atas. Upload storage privat dan ekspor tidak diuji ulang melalui browser pada perubahan tampilan ini. Tidak mengklaim kesamaan pixel per pixel; verifikasi visual memakai source desain sebelumnya dan screenshot hasil pemulihan.

## Lanjutan: Dokumen dan Impor Data

Tanggal: 13 November 2026. Acuan: `Documents.jsx` dan `DataManagement.jsx` sebelum integrasi.

- Dokumen kini memakai `LiveDocuments.jsx`: kartu E-Ijazah/TKA, tersedia/belum tersedia, simpan/hapus tautan oleh pengelola, lihat/unduh melalui pemeriksaan akses backend. Siswa langsung membuka datanya sendiri; guru/pengelola memilih kelas atau angkatan alumni. Alumni tanpa tahun lulus tetap dapat ditemukan dalam kelompok tersendiri.
- Pencarian NIS/nama, sorting dan pagination pemilih dokumen dilakukan server. Tahun ajaran dan semester membatasi penempatan kelas; alumni dipisahkan berdasarkan status lulus. Tidak menyalin data mock atau penyimpanan browser.
- Impor kembali memakai empat langkah, pilihan kartu, area seret/lepas, unduh template CSV/XLSX, format kolom dari API, tabel pratinjau per kolom, ringkasan baru/berubah/tetap/error, konfirmasi dan hasil selesai. Enam jenis impor backend tetap tersedia. Data master dan akun tetap dapat dibuka; perpindahan tab mempertahankan wizard.
- PASS 18 tes backend tanpa skip. Tambahan skenario: pemisahan siswa aktif/alumni, tahun lulus kosong, semester berbeda, pencarian NIS, allowlist sorting, akses roster ditolak bagi siswa, serta URL unduh dokumen mengikuti kepemilikan.
- PASS Chrome dengan akun pengelola (login + MFA), guru, dan siswa pada database sintetis terpisah: tautan folder ditolak; tautan file disimpan/dihapus/disimpan kembali; kartu tersedia terlihat oleh pembaca tanpa editor; pemilihan alumni; template CSV; impor invalid menonaktifkan konfirmasi; pratinjau 12 baris memakai pagination; commit valid berhasil; status selesai bertahan setelah membuka Data master.
- PASS ukuran 360/768/1440 tanpa overflow halaman dan tanpa exception JavaScript pada pemilih siswa/alumni, kartu dokumen, pilihan jenis, unggah, pratinjau invalid/valid dan hasil impor. Screenshot ditinjau langsung untuk kartu dokumen mobile, pilihan jenis desktop dan pratinjau desktop.
- PASS lint tanpa error (tujuh warning lama), build produksi, pemeriksaan bundle dan `git diff --check`. OpenAPI mencakup roster dokumen, angkatan/kelas dan opsi unduh.
- Identitas sekolah dipertahankan: Poppins, token navy/emas, banner Dokumen dari desain acuan, ikon Lucide dan kartu yang mengalir ke satu kolom pada ponsel. Teks prototipe dan sertifikat demo tidak diaktifkan kembali.

Artefak pemeriksaan lokal: `.local/browser-backend/dokumen-*.png` dan `impor-*.png`. Data serta kredensial aplikasi lokal pengguna tidak diubah oleh smoke test. Tautan uji Drive tidak dibuka ke layanan eksternal; izin file Drive yang sebenarnya tetap dikelola sekolah. XLSX tidak diuji ulang melalui browser pada perubahan ini; validasi parser XLSX tetap tercakup dalam tes backend.

## Dashboard Saya siswa/orang tua

Acuan `ParentDashboard.jsx`. Route `/my-dashboard` kini memakai `LiveParentDashboard.jsx`: sambutan/avatar, periode monitoring, empat KPI, ringkasan akademik, tren, donut kehadiran, nilai per mapel, area perhatian dan riwayat semester. Rincian tabel backend tetap dapat dibuka. Kelas pada profil mengikuti semester pilihan, data kosong tetap null. Rekap kehadiran dihitung server dan didokumentasikan dalam OpenAPI.

Verifikasi: lint tanpa error (tujuh warning lama), build dan bundle lolos; 18 tes backend lulus termasuk total kehadiran 30 hari (27 hadir, masing-masing satu izin/sakit/alpa). Chrome dengan akun siswa pada database sintetis terpisah menguji filter semester, rincian dan lebar 360/768/1440 tanpa overflow atau exception. Screenshot desktop ditinjau di `.local/browser-backend/dashboard-siswa-1440.png`; versi mobile/tablet tersedia pada folder sama. Komponen lama yang bebas mock digunakan kembali, termasuk avatar, KPI, periode, donut dan tabel riwayat. Identitas warna sekolah/Poppins dipertahankan. Akun dan kredensial lokal pengguna tidak diubah. Bukan klaim kesamaan pixel per pixel.

## Detail monitoring pengelola/guru ? 16 November 2026

`LiveStudent.jsx` disesuaikan dengan source `StudentDetail.jsx`: tombol kembali, profil/avatar, badge status, periode monitoring, empat KPI, tren dan rekap kehadiran berdampingan, bar nilai mapel, serta riwayat semester. Filter tren mapel dan tabel rincian backend tetap tersedia. Token tema dan komponen lama yang bebas mock digunakan kembali. Null tetap ditampilkan sebagai data belum lengkap; kelas mengikuti semester pilihan.

Verifikasi: lint tanpa error (tujuh warning lama), build dan pemeriksaan bundle lulus. Chrome memakai akun guru sintetis: pilih kelas/siswa, detail, semester sebelumnya, buka rincian, kembali ke monitoring; ukuran 360/768/1440 tanpa overflow atau exception. Screenshot desktop ditinjau di `.local/browser-backend/detail-staf-1440.png`. Pengelola menggunakan route/komponen detail yang sama; login MFA pengelola tidak diuji ulang untuk perubahan presentasi ini. Backend dan kredensial pengguna tidak diubah.
