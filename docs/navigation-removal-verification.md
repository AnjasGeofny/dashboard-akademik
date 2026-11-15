# Penyederhanaan navigasi admin dan guru

Performa Akademik, Kehadiran, Performa Kelas, dan detail kelas dihapus dari routing serta berkas halaman. Sidebar, navigasi mobile, dan daftar judul header mengikuti halaman yang tersisa. Data nilai/kehadiran tetap digunakan Ringkasan dan monitoring siswa.

Arah tampilan mengikuti identitas sekolah dan layout yang sudah ada. ENERGY 1 / RHYTHM 2 / MOTION 1. Perubahan hanya mengurangi tujuan navigasi sesuai permintaan pengguna.

- PASS Hard Gate: menu lama tidak ditemukan di sidebar maupun navigasi mobile. Semua tautan yang tersisa diklik di browser untuk admin, guru, dan siswa pada lebar 360 dan 1440 piksel; URL tujuan sesuai dan tidak ada overflow halaman.
- PASS Purpose Gate: penghapusan menu mengikuti penghapusan halaman; tidak ada aset, ikon, warna, atau efek dekoratif baru.
- PASS Liveliness: pola menu aktif, identitas sekolah, hierarki konten, serta dials tetap mengikuti desain yang sudah ada.
- PASS Craftsmanship: akses langsung ke `/academic`, `/attendance`, `/class`, dan `/class/c-x-1` kembali ke Ringkasan bagi admin/guru dan dashboard pribadi bagi siswa. Guru tetap tidak dapat mengakses Impor Data, dan siswa tidak dapat mengakses detail siswa lain. Tidak ada exception browser.
- PASS build: `npm.cmd run build` berhasil, dengan peringatan ukuran bundle yang sudah ada.
- PASS lint: `npm.cmd run lint` tanpa error; lima warning lama tersisa.
- PASS integritas perubahan: `git diff --check` berhasil dan pencarian kode tidak menemukan impor atau route halaman yang sudah dihapus.

Menu admin: Ringkasan, Monitoring Siswa, Prestasi Siswa, Dokumen, Impor Data. Menu guru sama tanpa Impor Data. Menu siswa tetap Dashboard, Prestasi, dan Dokumen.

## Kartu Ringkasan

Kartu Ringkasan kini berisi Total Siswa, Total Kelas, dan Perlu Perhatian. Kartu rata-rata nilai serta persentase kehadiran dihapus. Total siswa/kelas dihitung melalui `getSchoolTotals()` di lapisan utilitas; indikator perhatian tetap mengikuti semester terpilih.

- PASS Hard Gate: browser admin/guru menampilkan tepat tiga kartu. Nilai sesuai data demo: 42 siswa, 6 kelas; perhatian berubah dari 13 pada semester pertama 2024/2025 menjadi 8 pada semester pertama 2025/2026. Filter tahun ajaran dan tautan monitoring berfungsi, tanpa exception runtime.
- PASS Purpose Gate: ikon siswa, sekolah, dan peringatan sesuai isi; pembatas memisahkan tiga angka dalam satu kelompok ringkasan. Tidak ada warna atau aset baru.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1 mengikuti tampilan yang ada. Angka utama menjadi fokus, dan indikator perhatian mempertahankan warna status.
- PASS Craftsmanship: kartu tersusun satu kolom pada 360 piksel dan tiga kolom pada 768/1440 piksel, tanpa overflow. Build berhasil, lint tanpa error dengan lima warning lama, serta pemeriksaan whitespace berhasil.

## Grafik jumlah siswa per kelas

Grafik tren rata-rata akademik dan status kehadiran di Ringkasan dihapus. Grafik Jumlah Siswa per Kelas menampilkan jumlah terdaftar saat ini, dengan label yang membedakannya dari data nilai per semester. Grafik nilai per tingkat dan per kelas tetap tersedia.

- PASS Hard Gate: admin/guru tidak lagi melihat kedua grafik yang dihapus. Enam batang menampilkan 7, 7, 7, 6, 7, dan 8 siswa, sesuai data kelas dan total 42 siswa. Tooltip menampilkan bilangan bulat; daftar teks tersedia bagi pembaca layar. Kondisi tanpa kelas menggunakan empty state ChartContainer.
- PASS Purpose Gate: batang memudahkan perbandingan jumlah antarkelas; warna memakai token primary sekolah. Tidak ada aset dekoratif baru.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1 dipertahankan. Grafik jumlah siswa memakai lebar penuh, diikuti dua grafik nilai berdampingan pada desktop dan bertumpuk pada ponsel.
- PASS Craftsmanship: agregasi menggunakan `getStudentCountByClass()` di utils; format bilangan bulat bersifat opsional sehingga grafik nilai tetap memakai desimal. Cleanup D3 menghentikan transisi dan melepas listener. Browser admin/guru lolos pada lebar 360/768/1440, termasuk resize, tooltip, filter tahun, dan navigasi monitoring. Screenshot mobile diperiksa; tidak ada exception runtime. Build dan lint lolos dengan warning lama.

## Grafik jumlah dan status monitoring per kelas

Grafik jumlah siswa kini memakai batang horizontal bertumpuk untuk Baik, Perlu Dipantau, dan Perlu Perhatian. Total siswa ditampilkan di ujung batang; pemilihan kelas menampilkan rincian tiga status di bawah grafik. Status mengikuti semester terpilih, sedangkan pengelompokan memakai kelas siswa saat ini, sesuai tabel monitoring. Dua grafik nilai per tingkat/per kelas dihapus. Tabel Siswa yang Memerlukan Perhatian dipertahankan.

Agregasi sebelumnya diganti `getClassMonitoringSummary(semesterId)`, berdasarkan status dari `getEnrichedStudents()`/`getStudentStatus()`. Grafik memakai D3 dengan `useResizeObserver`, cleanup listener, dan pemulihan fokus saat gambar diperbarui.

- PASS Hard Gate: jumlah ketiga status sama dengan total setiap kelas; total 42 siswa dan jumlah perhatian/dipantau cocok dengan ringkasan global pada ketiga semester. Semua enam baris kelas dapat dipilih melalui klik, Enter, atau Space. Fokus tetap berada pada kelas yang dipilih, dan Tab berpindah ke kelas berikutnya. Label pembaca layar menyebut total serta ketiga status, termasuk nol.
- PASS Purpose Gate: batang horizontal menjaga nama kelas terbaca di ponsel; tiga warna status memakai token success-light/warning-light/danger-light dengan teks gelap. Angka per segmen dan rincian tertulis melengkapi penanda warna. Sorotan baris menunjukkan kelas yang sedang diperiksa.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1. Grafik perbandingan menjadi fokus Ringkasan; tabel perhatian tetap langsung di bawahnya. Pembaruan grafik tidak menambahkan animasi dekoratif.
- PASS Craftsmanship: uji admin/guru mencakup tiga semester, seluruh kelas, keyboard, resize pada 360/768/1440 piksel, dan navigasi dari baris tabel menuju detail siswa. Target baris minimal 44 piksel, tidak ada overflow halaman atau exception browser. Screenshot ponsel/desktop diperiksa. Build berhasil dan lint tanpa error dengan lima warning lama.

## Penyesuaian menjadi bar chart vertikal

Sesuai permintaan berikutnya, batang kini vertikal dengan kelas pada sumbu horizontal dan jumlah siswa pada sumbu vertikal. Tiga warna status tetap bertumpuk; total berada di atas batang. Pemilihan kelas, rincian status, dan tabel perhatian tetap tersedia.

- PASS Hard Gate: jumlah/status, pemilihan enam kelas, keyboard, fokus, pergantian tiga semester, serta navigasi tabel diuji ulang untuk admin/guru. Area sentuh tiap kolom minimal 44 piksel; ponsel memakai gulir di area grafik tanpa memperlebar halaman.
- PASS Purpose Gate: orientasi vertikal mengikuti permintaan pengguna. Angka segmen, legenda tiga warna, dan total di atas batang menjelaskan komposisi tiap kelas.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1 dipertahankan; grafik menjadi fokus dan tidak menambah animasi.
- PASS Craftsmanship: screenshot 360/1440 piksel diperiksa, resize 768 piksel diuji, tidak ada exception browser. Build berhasil dan lint tanpa error dengan warning lama.

## Gaya batang mengikuti referensi pengguna

Grafik memakai batang solid dengan sudut membulat, total di atas batang, sumbu jumlah siswa, dan garis bantu tipis seperti referensi Nilai per Mata Pelajaran. Baik memakai token primary-light, Perlu Dipantau memakai warning, dan Perlu Perhatian memakai danger. Sorotan kolom, angka di dalam segmen, serta panel rincian di bawah grafik dihapus. Rincian tersedia melalui tooltip pada hover, fokus, klik, atau ketukan; Escape dan klik di luar menutupnya.

- PASS Hard Gate: angka setiap kelas dan rincian tooltip cocok pada tiga semester untuk admin/guru. Keyboard Enter/Space/Tab serta Escape diuji; label aksesibel menyebut ketiga jumlah status. Target kelas tetap lebar minimal 44 piksel dan grafik memiliki gulir internal di layar kecil.
- PASS Purpose Gate: gaya batang mengikuti gambar pengguna; warna tambahan menunjukkan status, tanpa efek dekoratif baru. Tooltip memakai warna tema dengan teks putih, dan legendanya memberi nama setiap status.
- PASS Liveliness: ENERGY 1 / RHYTHM 2 / MOTION 1; tinggi grafik dipadatkan menjadi 340 piksel agar komposisi menyerupai referensi, dengan tabel perhatian langsung di bawah.
- PASS Craftsmanship: screenshot 360/1440 piksel diperiksa dan resize 768 piksel diuji. Sudut klip membulat diterapkan pada enam batang. Tabel tetap dapat membuka detail siswa. Build dan lint berhasil tanpa warning baru; tidak ada exception browser.
