# Verifikasi monitoring per semester

Lingkup: dashboard siswa, detail monitoring siswa untuk guru/pengelola, dan penghapusan notifikasi navbar. Data masih demo, tanpa penyimpanan backend.

## Arah tampilan

Mengikuti identitas sekolah yang ditetapkan di AGENTS.md: token primary/accent, Poppins, dan pola formulir aplikasi. ENERGY 1 / RHYTHM 2 / MOTION 1. Profil menjadi fokus awal; filter memisahkan profil dari angka periode terpilih; tabel menyediakan perbandingan lintas semester. Warna baris terpilih menunjukkan periode aktif. Tidak ada aset atau animasi baru.

## Hasil pemeriksaan

- PASS build: `npm.cmd run build` berhasil. Peringatan ukuran bundle masih muncul.
- PASS lint: `npm.cmd run lint` tanpa error, dengan tujuh warning kode yang sudah ada.
- PASS siswa: login, memilih ketiga semester, dan keluar berhasil. Rata-rata berubah 75,8 / 78,2 / 80,8; kehadiran berubah 93,2% / 93,9% / 91,7% sesuai getter data.
- PASS guru dan pengelola: login, membuka Monitoring Siswa, memilih XI-1, lalu Reza Mahendra berhasil. Ketiga semester menampilkan rata-rata 75,6 / 79,3 / 79,8 dan kehadiran 91,7% / 89,4% / 88,6% sesuai getter data.
- PASS riwayat kelas: Reza menampilkan X-1 pada 2024/2025 dan XI-1 pada 2025/2026. Data kelas lama siswa X ditulis belum tersedia. Riwayat XI/XII diberi keterangan contoh kenaikan kelas.
- PASS keyboard: fokus pada pilihan semester dan ArrowUp mengganti periode untuk ketiga role. Indikator fokus terlihat pada tangkapan layar desktop.
- PASS responsif: lebar dokumen tidak melebihi viewport pada 360, 768, dan 1440 piksel untuk ketiga role. Tinggi select minimal 44 piksel. Tabel memiliki area gulir sendiri.
- PASS navbar: tombol notifikasi tidak ditemukan untuk ketiga role; tombol keluar berfungsi. Header menampilkan 2024/2025 dan Genap setelah semester tersebut dipilih.
- PASS akses siswa: percobaan membuka detail siswa lain diarahkan kembali ke dashboard pribadi.
- PASS runtime: tidak ada exception aplikasi selama alur browser yang diuji.
- PASS perubahan berkas: `git diff --check` tanpa masalah whitespace.

## Delivery gate antislop

Pemeriksaan dibatasi pada perubahan ini, bukan audit keseluruhan aplikasi.

- PASS Hard Gate: kontrol semester diuji di browser dan lewat keyboard, label terhubung ke select, tidak ada navigasi/aset baru, dan data contoh diberi label. Kondisi tanpa data menampilkan pesan, bukan ringkasan nol; cabang ini diperiksa pada kode. Data diimpor sinkron sehingga tidak ada permintaan jaringan yang membutuhkan status loading baru.
- PASS Purpose Gate: warna sekolah dan Poppins mengikuti identitas proyek; border memisahkan periode dari profil; warna baris menandai pilihan aktif. Tidak ada efek dekoratif baru.
- PASS Liveliness: dials mengikuti arah di atas; profil, filter, ringkasan, grafik, dan tabel memiliki fungsi serta hierarki berbeda. Aksen sekolah dan pola kartu yang ada dipertahankan.
- PASS Craftsmanship: agregasi riwayat berada di `calculations.js`, selector dipakai bersama oleh kedua halaman, semester menyelaraskan tahun ajaran, dan riwayat yang tidak diketahui tidak ditebak. Perubahan pengguna pada avatar dan halaman lain dipertahankan.

## Batas data

Riwayat demo tersedia untuk tiga semester yang sudah ada pada aplikasi. Pemetaan kelas lama XI/XII mengasumsikan nomor rombel tetap saat naik kelas; ini bukan riwayat sekolah yang terverifikasi. Sebelum memakai data nyata, ganti isi `studentClassHistory` dengan catatan kelas per siswa dan tahun ajaran.

## Penyempurnaan panel semester dan kehadiran

Arah visual tetap ENERGY 1 / RHYTHM 2 / MOTION 1. Panel semester menyatukan judul, kontrol periode, serta kelas periode terpilih. Ikon kalender menunjukkan fungsi waktu; panah digunakan untuk navigasi semester. Warna primary-50 menonjolkan pilihan yang bisa diubah. Donut dan rincian jumlah hari menggunakan token warna status yang sama agar hubungan keduanya jelas.

- PASS Hard Gate: dropdown dan kedua tombol diuji untuk siswa, guru, serta pengelola; tombol sebelumnya nonaktif di semester pertama dan berikutnya nonaktif di semester terakhir. Label dan fokus keyboard tetap berfungsi. Tidak ada aset baru. Keadaan kehadiran kosong menggunakan `isEmpty` pada ChartContainer.
- PASS Purpose Gate: panel mengelompokkan kontrol periode, footer menampilkan konteks kelas, dan penanda warna rincian berfungsi sebagai legenda donut. Kartu Ringkasan Kehadiran yang berulang dihapus.
- PASS Liveliness: identitas sekolah dipertahankan, hierarki judul/filter/konteks jelas, dan rincian kehadiran berupa daftar ringkas dalam panel grafik.
- PASS Craftsmanship: tiga semester dan ketiga role diuji ulang; empat angka rincian cocok dengan getter kehadiran. Browser tidak mencatat exception. Layout diuji pada 360, 768, dan 1440 piksel, serta tangkapan layar mobile diperiksa. Cleanup D3 menghentikan transisi dan melepas handler saat data atau ukuran berubah.
- PASS build dan lint: build berhasil, lint tanpa error dengan tujuh warning lama. Peringatan ukuran bundle masih ada.

## Kelas dalam pilihan semester

Label pilihan sekarang memuat kelas yang tercatat, semester, dan tahun ajaran, misalnya `Kelas X-1 · Semester 1 2024/2025`. Bagian bawah panel yang mengulang keterangan kelas dihapus. Tabel riwayat performa tetap dipertahankan. Periode tanpa riwayat kelas tetap menampilkan semester dan tahun tanpa menebak kelasnya.

- PASS Hard Gate: label pilihan sesuai data untuk ketiga role; dropdown, tombol sebelumnya/berikutnya, dan keyboard diuji. Lebar halaman tidak melampaui viewport 360, 768, dan 1440 piksel. Pada ponsel, dropdown memakai baris penuh agar label lebih panjang tetap terbaca.
- PASS Purpose Gate: kelas dan periode disatukan dalam satu pilihan; informasi kelas yang berulang di bawahnya dihapus sesuai permintaan pengguna.
- PASS Liveliness: arah visual dan dials sebelumnya dipertahankan; panel lebih ringkas dengan hierarki label dan kontrol yang sama.
- PASS Craftsmanship: riwayat performa tetap muncul, perubahan semester tetap memperbarui data, dan tidak ada exception browser. Build berhasil; lint tanpa error dengan warning lama yang sama.
