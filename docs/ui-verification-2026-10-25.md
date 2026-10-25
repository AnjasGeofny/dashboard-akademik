# Verifikasi UI SIMONAKA

Tanggal: 25 Oktober 2026. Mode antislop: during, dipilih pengguna dalam sesi.

## Arah dan keputusan desain

Dashboard monitoring sekolah untuk pengelola, guru, siswa, dan orang tua. Bahasa visual mengikuti laporan akademik: judul singkat, angka mudah dibandingkan, dan ruang baca yang cukup untuk grafik. ENERGY 1 / RHYTHM 2 / MOTION 1.

| Keputusan | Alasan |
| --- | --- |
| Pertahankan token biru dan emas sekolah | Menjaga identitas SMA Patra Dharma sesuai instruksi pengguna. |
| Pertahankan Poppins dan ikon Lucide | Mengikuti identitas dan konvensi proyek; ikon menjelaskan navigasi atau tindakan. |
| Tema terang dengan sidebar biru | Mempertahankan konteks laporan sekolah dan kontras teks, tabel, serta grafik. |
| Ringkasan KPI dalam satu bidang | Keempat angka mengacu pada periode yang sama dan perlu dibandingkan. |
| Judul halaman tanpa banner promosi | Memberi ruang lebih besar untuk data dan tindakan pengguna. |
| Grafik tren lebih lebar | Label semester membutuhkan lebih banyak ruang dibandingkan tiga kategori tingkat kelas. |
| Panel grafik tetap terpisah | Membedakan ukuran, satuan, dan konteks tiap visualisasi. |
| Shadow hanya pada panel mengambang yang diperbarui | Menandai notifikasi dan menu mobile yang berada di atas konten. |
| Empat menu utama mobile dan tombol Lainnya | Delapan tujuan tetap tersedia tanpa menyempitkan sasaran sentuh. |
| Login dua bidang, tersusun vertikal di ponsel | Identitas sekolah dan formulir mempunyai ruang baca masing-masing. |
| Gerak UI terbatas pada umpan balik interaksi | Pembaca bisa memusatkan perhatian pada data; perilaku D3 yang ada dipertahankan. |

Implementasi renderer D3, data, perhitungan agregasi, dan aturan akses route tidak diganti. Perubahan grafik terbatas pada pembungkus dan warna seri ringkasan dari token tema.

## Pemeriksaan browser

Dijalankan pada Vite lokal menggunakan Chrome headless. Screenshot desktop dan mobile juga diperiksa secara visual. Pemeriksaan ini mencakup komponen dan alur yang terpengaruh perubahan; bukan audit seluruh fitur aplikasi.

| Interaksi | Hasil |
| --- | --- |
| Login kosong | Validasi input wajib muncul. |
| Login salah | Pesan error tampil setelah status pemeriksaan akun. |
| Tampilkan/sembunyikan kata sandi | Jenis input berubah sesuai tombol. |
| Bantuan akun | Panel terbuka, input kosong menonaktifkan tindakan, kembali menampilkan formulir login. |
| Tautan bantuan | URL dan pesan diperiksa melalui DOM; nomor contoh diberi label, tanpa mengirim pesan. |
| Demo pengelola, guru, dan siswa | Akun masuk dengan role masing-masing; siswa menuju dashboard pribadi. |
| Sidebar | Ciutkan dan perluas memperbarui lebar panel dan area konten. |
| Notifikasi | Panel terbuka, Escape menutup, tautan menuju monitoring siswa. |
| Filter tahun dan semester | Pilihan tahun memperbarui semester; atur ulang mengembalikan periode awal. |
| Tabel | Sort naik/turun, halaman berikutnya, dan klik siswa menuju detail bekerja. |
| Monitoring siswa | Memilih kelas membuka tabel; pencarian tanpa hasil menampilkan keadaan kosong. |
| Navigasi desktop | Delapan route pengelola yang tersedia dapat dibuka. |
| Navigasi mobile | Menu tambahan terbuka; Escape, klik luar, dan memilih tujuan menutup panel. |
| Fokus menu mobile | Escape mengembalikan fokus ke tombol Lainnya. |
| Footer mobile | Isi terakhir dapat digulir sampai terlihat di atas navigasi bawah. |
| Akses role | Guru tidak memiliki menu impor; siswa memiliki tiga menu dan tidak melihat kontrol simpan dokumen. |
| Keyboard | Fokus terlihat, Enter menjalankan navigasi dan logout, skip link memindahkan fokus ke isi. |
| D3 | Empat grafik ringkasan terisi; tooltip batang muncul saat hover; grafik mengikuti resize. |
| Impor | Pilih template, lanjut unggah, dan kembali memperbarui indikator langkah. |
| Console aplikasi | Tidak ada error JavaScript pada pemeriksaan akhir. |

Lebar 320, 390, 768, 1024, dan 1440 px diperiksa pada login, ringkasan, akademik, kehadiran, kelas, monitoring siswa, halaman awal prestasi, dokumen, impor, dan dashboard siswa. Tidak ada overflow horizontal pada halaman. Tabel lebar tetap dapat digeser di dalam wadahnya. Dua masalah pada panduan dan indikator langkah impor diperbaiki setelah ditemukan dalam pemeriksaan.

## Delivery Gate antislop

Status berikut berlaku untuk UI yang ditambahkan atau diperbarui dalam perubahan ini.

- PASS R-02: teks baru berbahasa Indonesia, tanpa em dash atau slogan promosi.
- PASS R-03: lima lebar layar diuji; menu mobile memakai sasaran sentuh minimal 44 px dan ruang untuk safe area.
- PASS R-17/R-18/R-36/R-38: angka berasal dari mock proyek; footer dan login menyebut data contoh, tanpa klaim atau testimoni baru.
- PASS R-23: memakai identitas, ikon, dan tujuan navigasi proyek yang sudah ada; tidak membuat logo atau foto baru.
- PASS R-24/R-26: navigasi, filter, tabel, login, notifikasi, dan menu yang diperbarui diuji dengan hasil tercatat di atas.
- PASS R-25: kontras token primary/card 11,98:1; secondary/card 5,93:1; muted/bg 4,78:1; sidebar/accent 8,40:1; danger/card 4,83:1.
- PASS R-27: login memiliki status memuat dan error; tabel memiliki keadaan kosong. Data dashboard tetap sinkron dari mock, tanpa penundaan pemuatan buatan.
- PASS R-28: tidak menambahkan FAQ.
- PASS R-32: label filter terhubung ke select; fokus, navigasi Enter, Escape, dan skip link diuji.
- PASS R-33: implementasi ditulis langsung pada JSX/CSS; skrip browser hanya menguji, tidak menulis ulang source.
- PASS R-34: tetap memakai satu tema terang; tidak menambahkan mode yang belum diverifikasi.
- PASS R-35: build, lint, inspeksi screenshot, dan interaksi browser dijalankan.
- PASS R-37: arah visual berasal dari identitas sekolah dan instruksi pengguna; dials dinyatakan sebelum implementasi.
- PASS R-01/R-07/R-10/R-12/R-13: login memakai bidang solid; banner dekoratif dihilangkan; bayangan panel mengambang mempunyai fungsi elevasi.
- PASS R-04/R-06: Poppins dan Lucide mengikuti konvensi proyek; ikon dipakai untuk identitas pendidikan, tujuan navigasi, atau tindakan.
- PASS R-08/R-09/R-14: panah ringkasan menuju halaman monitoring; status tetap bermakna; angka KPI tidak lagi membutuhkan kotak ikon berwarna.
- PASS R-19/R-22: tidak menambah ilustrasi atau animasi dekoratif; renderer dan interaksi D3 dipertahankan.
- PASS Liveliness: judul dan angka menjadi fokus; emas menandai navigasi aktif; ritme membedakan periode, ringkasan, grafik, dan tabel.
- PASS C-1/C-2/C-3: alasan komposisi tercatat; setiap bagian melayani laporan atau tindakan nyata.
- PASS C-4/C-5: keadaan kosong/error dan variasi lebar diperiksa; tidak menambahkan data fiktif di luar mock yang telah diberi label.
- PASS R-05/R-11/R-15/R-16: komposisi mengikuti laporan sekolah, radius konsisten, tombol memakai nama tindakan, dan teks baru tanpa jargon promosi.
- PASS R-20/R-21/R-29/R-30/R-31: identitas sekolah dan tema awal dipertahankan; tidak meniru produk lain; keputusan utama beserta alasan tercatat.

## Pemeriksaan kode

`npm run lint` selesai tanpa error, dengan delapan warning yang sudah ada tentang unused declarations dan ekspor Fast Refresh. `npm run build` berhasil; Vite tetap memberi peringatan ukuran chunk di atas 500 kB. `git diff --check` bersih.

Autentikasi tetap demo client-side. Impor tetap memakai state lokal. Tautan bantuan WhatsApp masih contoh dan kini diberi label di UI.
