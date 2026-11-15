# Kategori keagamaan pada prestasi non-akademik

Halaman Prestasi memiliki dua tab: Akademik dan Non-Akademik. Keagamaan tersedia sebagai kategori non-akademik untuk mencatat hafalan juz, kegiatan imam salat, serta kegiatan lainnya lewat formulir prestasi yang sama. Tab Pemantauan Ibadah, kartu hafalan/imam/poin, progres hafalan, dan penghargaan ibadah terpisah dihapus.

Data contoh serta catatan `religious` dari penyimpanan browser lama dipetakan ke kategori `keagamaan`. ID, siswa, judul, tanggal, capaian, penghargaan lama sebagai teks capaian, dan verifikator dipertahankan. Poin dan tingkatan bintang tidak dihitung lagi. Catatan lama memakai tingkat Sekolah sesuai lingkup pemantauan sebelumnya. Penyimpanan tetap lokal di browser; format baru disimpan ketika pengelola menambah atau menghapus catatan.

## Verifikasi

- PASS pengelola: memilih kelas dan siswa, membuka Non-Akademik, memfilter Keagamaan, menambah hafalan juz dan kegiatan imam tanpa sertifikat, menyimpan, membatalkan formulir, dan membuka ulang halaman berhasil.
- PASS guru/siswa: kategori Keagamaan serta catatan terlihat, tanpa tombol tambah/hapus. Siswa hanya melihat data miliknya.
- PASS migrasi: dua catatan lama menjadi dua prestasi Keagamaan; jumlah juz/kali, teks penghargaan, dan verifikator tetap tampil. Setelah penambahan catatan dan pembukaan ulang, ID lama tetap satu kali. Migrasi ulang atas ID yang sama tidak menduplikasi data.
- PASS hapus: catatan hasil migrasi dapat dihapus oleh pengelola melalui konfirmasi dan hilang dari penyimpanan.
- PASS kondisi kosong: kategori tanpa catatan menampilkan pesan belum ada prestasi.
- PASS responsif: lebar halaman tidak melampaui viewport 360, 768, dan 1440 piksel pada ketiga role.
- PASS runtime: tidak ada exception browser pada alur yang diuji.
- PASS build/lint: build produksi berhasil, lint tanpa error dengan lima warning lama. Peringatan ukuran bundle tetap ada.

## Delivery gate antislop

Arah desain mengikuti pola formulir dan kartu Prestasi serta identitas sekolah yang sudah ada. ENERGY 1 / RHYTHM 2 / MOTION 1.

- PASS Hard Gate: kontrol kategori/formulir terhubung ke perilaku nyata, state kosong tersedia, role gating tetap berlaku, dan data yang ditampilkan berasal dari data demo atau penyimpanan pengguna. Tidak ada aset baru.
- PASS Purpose Gate: Keagamaan menggunakan filter dan formulir non-akademik yang sama agar pencatatan berada dalam satu alur. Dua kartu statistik mewakili dua jenis prestasi yang tersedia; indikator poin yang tidak lagi digunakan dihapus.
- PASS Liveliness: hierarki profil, ringkasan, tab, filter, serta daftar mengikuti desain yang ada. Jumlah kartu disesuaikan menjadi satu kolom pada ponsel dan dua kolom pada layar lebih lebar.
- PASS Craftsmanship: agregasi ringkasan/kategori berada di `calculations.js`, migrasi terpisah dari UI, sertifikat tetap melalui sanitasi, serta data tersimpan tidak dihapus ketika halaman dibuka. Pengujian mencakup pencatatan, pembukaan ulang, migrasi, duplikasi, penghapusan, role, dan responsivitas.

## Perapian kartu statistik

Ikon berada di sisi kiri angka dan label; lebar ikon, padding, serta tinggi baris angka sama pada kedua kartu. Posisi isi dimulai dari atas agar label yang membungkus pada tablet tidak menggeser angka. Keterangan tingkat tertinggi dan total prestasi bidang akademik dihapus, termasuk agregasi tingkat tertinggi yang sudah tidak dipakai.

- PASS Hard Gate: teks yang diminta dihapus tidak ditemukan; tidak ada overflow pada 360, 640, 768, 1024, dan 1440 piksel.
- PASS Purpose Gate: ukuran ikon seragam serta angka tabular membantu membandingkan jumlah prestasi. Warna tetap memakai identitas kategori yang sudah ada.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1 dipertahankan, dengan angka sebagai fokus kartu dan label langsung di bawahnya.
- PASS Craftsmanship: koordinat vertikal angka dan label kedua kartu sama pada setiap lebar yang menampilkan dua kolom, termasuk 768 piksel ketika label Non-Akademik membungkus. Screenshot desktop diperiksa. Build berhasil, lint tanpa error dengan warning lama.
