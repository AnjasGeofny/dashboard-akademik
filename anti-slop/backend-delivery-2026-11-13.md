# Pemeriksaan UI integrasi backend

Lingkup: halaman aktif yang dihubungkan ke API. Arah mengikuti identitas sekolah yang sudah digunakan: primary navy, accent kuning, Poppins, logo yang sudah tersedia. Tidak membuat aset visual baru. ENERGY 1, RHYTHM 1, MOTION 1: tabel dan formulir menjadi pusat kerja, dengan D3 sebagai visualisasi pendamping.

Status berikut memeriksa implementasi lokal, bukan kelulusan rilis produksi. Bukti dan batas pengujian tercatat di `docs/backend-verification.md`.

## Hard gate

- PASS R-02: teks baru memakai Bahasa Indonesia langsung; placeholder kosong memakai “Belum tersedia”.
- PASS R-03: Chrome memeriksa lebar 360/768/1440; screenshot mobile tidak memiliki overflow halaman; tabel mempunyai scroll container sendiri.
- PASS R-17: angka dashboard berasal dari API PostgreSQL; mapel tanpa data menjadi null, bukan angka rekaan.
- PASS R-18: tidak menambahkan testimonial.
- PASS R-23: logo sekolah yang ada dipakai kembali; tidak membuat ilustrasi/avatar atau mengunduh aset visual baru.
- PASS R-24: navigasi aktif menuju route yang terdaftar dalam App dan dilindungi role.
- PASS R-25: pasangan teks tema utama diukur: muted pada background 4,78:1; secondary 5,53:1; primary pada putih 11,98:1; primary pada accent 6,68:1; danger pada background 4,50:1.
- PASS R-26: tombol baru terhubung ke submit, API, pagination, navigasi, atau pembatalan; kontrol kelola hanya tersedia untuk pengelola. Pembuatan/edit ekstrakurikuler dan konfirmasi impor diuji lewat browser.
- PASS R-27: ApiState, PeriodPicker, RecordForm, dan ServerTable menyediakan keadaan loading, gagal/retry, dan kosong; data filter lama tidak ditampilkan saat request berganti.
- PASS R-28: tidak ada FAQ tambahan.
- PASS R-32: formulir menggunakan label/input/select/button native, fokus terlihat, skip link menuju konten, tabel mendampingi chart agar data dapat dibaca tanpa hover.
- PASS R-33: perubahan ditulis pada source; tidak ada skrip yang memodifikasi source/CSS saat aplikasi berjalan.
- PASS R-34: tidak menambahkan toggle tema yang belum diimplementasikan.
- PASS R-35: build dan click-through browser direkam dalam skrip; login tiga role, MFA, filter semester, detail siswa, tab, formulir keikutsertaan, perubahan, impor/commit, navigasi akun, dan logout telah berjalan. Integrasi berkas eksternal dijelaskan sebagai pemeriksaan staging terpisah.
- PASS R-36: laporan membedakan tes lokal, respons storage simulasi, dan hal yang belum diuji di hosting.
- PASS R-37: mempertahankan arah visual proyek yang diberikan pengguna; backend tidak memperkenalkan gaya atau aset merek baru.
- PASS R-38: fixture hanya di database pengujian yang diberi nama `_test`, tidak dimuat pada aplikasi produksi.

## Purpose gate

- PASS R-01: warna navy menandai identitas sekolah; tidak menambah glow/gradient dekoratif.
- PASS R-04: lucide mengikuti instruksi proyek, mewakili navigasi dan tindakan yang sudah ada.
- PASS R-06: Poppins mengikuti identitas UI lama, kini disajikan lokal agar CSP tidak bergantung font eksternal.
- PASS R-07: garis grid hanya pada chart untuk membaca nilai.
- PASS R-08: tidak menambah panah sebagai hiasan tombol.
- PASS R-09: tab terpilih membedakan jenis prestasi; tidak menambah badge promosi.
- PASS R-10: tidak menambah glassmorphism.
- PASS R-12: batas formulir/tabel menandai kelompok data tanpa shadow besar.
- PASS R-13: tidak menambah efek glow.
- PASS R-14: angka ringkasan diposisikan bersama untuk membandingkan ukuran pada semester/filter yang sama.
- PASS R-19: gerak chart lama dipertahankan untuk transisi visual data, tanpa animasi dekoratif halaman baru.
- PASS R-22: tidak menambah ilustrasi generik.

## Liveliness dan kualitas

- PASS dials: UI operasional dengan warna aksen pada navigasi dan navy pada tindakan utama sesuai ENERGY/RHYTHM/MOTION 1.
- PASS fokus: judul halaman, ringkasan siswa, atau pratinjau impor menjadi fokus sesuai pekerjaan.
- PASS whitespace: jarak memisahkan filter, chart/tabel, dan formulir; tidak menambah section pemasaran.
- PASS aksen/motif: navigasi kuning dan header navy mengikuti identitas sekolah yang sama.
- PASS C-1/C-3/R-05/R-31: setiap halaman melayani input atau pembacaan data sekolah; susunan mengikuti alur kerja, bukan template landing page.
- PASS C-2/C-4: keadaan API dan kontrol native tersedia; perilaku penting diuji pada tiga ukuran viewport. Batas pengujian tercantum terpisah.
- PASS C-5: tidak ada angka keamanan, performa, atau kepatuhan yang diklaim tanpa hasil terukur.
- PASS R-11: form/tabel menggunakan radius kecil, bukan semua elemen berbentuk pill.
- PASS R-15/R-16: tindakan memakai kata “Simpan”, “Unggah dan validasi”, “Verifikasi”, “Lihat”, dan “Hapus”, tanpa copy promosi.
- PASS R-20/R-21/R-29/R-30: identitas navy-kuning dan label akademik sekolah dipertahankan; tidak memaksakan dark mode atau meniru produk lain.
