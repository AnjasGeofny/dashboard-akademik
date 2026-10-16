NOTULENSI 

Pembagian Hak Akses (Role) dan Fitur Utama Dashboard:



Sistem yang dibangun memiliki beberapa peran pengguna, yaitu orang tua, guru, pengelola, dan siswa.


Untuk siswa dan orang tua, dashboard akan menampilkan nilai-nilai serta aktivitas kegiatan seperti presensi kehadiran yang datanya dikumpulkan melalui pemindaian QR Code.


Untuk guru dan pengelola, dashboard menampilkan keseluruhan data siswa di SMA Patra Dharma, termasuk siapa yang memiliki nilai tertinggi dan analisis mata pelajaran mana yang nilainya rentan (rendah) atau cukup tinggi.


Input data nilai dilakukan oleh guru atau pengelola menggunakan format template Excel yang sudah disiapkan.


File Excel tersebut kemudian diunggah (di-upload) ke dalam dashboard berbasis website untuk memperbarui data secara otomatis.


Keamanan Login dan Pemisahan Website:



Terdapat usulan agar website pemantauan (monitoring) ini dipisah dari website utama sekolah dan cukup menggunakan tautan (link) saja.


Pemisahan ini bertujuan untuk menghindari kerentanan keamanan; jika website digabung, dikhawatirkan sistem loginnya akan mudah diretas.


Akses masuk (login) siswa akan menggunakan NISN (Nomor Induk Siswa Nasional) yang unik (5 digit) dan sudah didapatkan siswa sejak SD.


Penyimpanan E-Ijazah, Hasil TKA, dan Prestasi Siswa:



Terdapat diskusi mengenai kendala penyimpanan data E-Ijazah dan hasil TKA (Tes Kemampuan Akademik) dua tahun terakhir karena menggunakan storage yang besar.


Solusi yang disepakati adalah menyimpan file E-Ijazah dan TKA di Google Drive, kemudian sistem hanya menautkan link (tautan) ke Google Drive tersebut di dalam akun masing-masing siswa.


Sistem juga akan mencatat riwayat prestasi non-akademik siswa dalam bentuk daftar, di mana sertifikat lomba bisa diunggah dan dilihat hasilnya.


Terdapat fitur khusus untuk mencatat "prestasi" agama Islam, seperti pencapaian hafalan juz, jumlah membaca hadis, atau tugas menjadi imam salat, sehingga orang tua bisa melihat reward (penghargaan) tersebut di sistem.


Manajemen Database, Hosting, dan Keamanan Web:



Untuk manajemen pangkalan data (database), pengembang menyarankan penggunaan Supabase atau Firebase.


Mengenai biaya, domain dengan akhiran ".sch.id" diperkirakan biayanya di bawah Rp100.000, namun jika menggunakan server VPS (Virtual Private Server) akan ada biaya langganan bulanan atau tahunan.


Dari sisi keamanan (security), sistem akan mengimplementasikan password hashing agar kata sandi tidak bisa dilihat secara kasat mata oleh orang luar atau peretas.


Selain itu, akan dipasang pelindung dari HTML Injector untuk mencegah pihak luar memasukkan tag HTML yang bisa merubah tampilan halaman website sekolah.


Pengembang juga akan melakukan uji penetrasi (penetration testing) untuk mencari dan melaporkan celah keamanan sebelum sistem digunakan secara penuh.


Fitur Hotline dan Kendala Lupa Password:



Untuk memudahkan siswa atau orang tua yang lupa NISN atau butuh bantuan, akan disediakan fitur Hotline di halaman depan (sebelum login).


Hotline ini berbentuk tautan yang jika diklik akan langsung mengarahkan pengguna ke WhatsApp Tata Usaha (TU) sekolah.


Di awal perilisan, diusulkan agar kata sandi disamakan dengan NISN untuk mempermudah masuk, namun karena dinilai kurang aman, akan disediakan fitur "Lupa Password" atau reset password yang dikelola oleh admin.


Visualisasi Data (Chart) dan Kendala Kurikulum:



Dashboard akan dilengkapi dengan chart (seperti bar chart atau pie chart) untuk membandingkan perkembangan prestasi dan nilai siswa antar semester.


Muncul diskusi mengenai kendala perbandingan grafik dari kelas 10 ke kelas 11/12, karena mata pelajaran di kelas 10 masih bersifat umum, sedangkan di kelas 11 dan 12 sudah ada penjurusan (IPA/IPS).


Solusinya, grafik perbandingan nilai hanya akan menyambungkan mata pelajaran yang linier, misalnya perbandingan nilai khusus antara kelas 11 dan 12 saja.


Untuk siswa pindahan, grafik di semester awal sebelum mereka masuk ke sekolah akan dibiarkan kosong, dan grafik baru akan berjalan sejak semester pertama mereka bergabung.


Input Nilai Tengah Semester dan Kehadiran:



Sistem ini dirancang untuk menampung nilai ujian harian dan ujian tengah semester (mid semester), agar data tersebut tidak terbuang sia-sia.


Tidak seperti E-Rapor pemerintah yang biasanya baru diisi mendekati akhir semester, dashboard ini diharapkan bisa diperbarui secara berkala (misal per tiga bulan).


Rekapitulasi kehadiran (Sakit, Izin, Alpa) yang seringkali kosong di rapor tengah semester manual akan diwajibkan untuk diinput ke dalam sistem ini.


Tahap Uji Coba (Testing) dan Pengumpulan Kebutuhan Desain:



Sistem akan memungkinkan pengguna untuk mencetak (ekspor) data seperti nilai, chart, E-Ijazah, dan TKA secara langsung dalam format PDF.


Akan ada uji coba dengan meminta sampel data (dummy) dari 1 atau 2 guru untuk memastikan sistem berfungsi sebelum diterapkan ke seluruh sekolah.


Pengembang meminta pihak sekolah untuk menyediakan logo asli sekolah dan pedoman warna (color palette) agar tampilan dashboard selaras dengan identitas SMA Patra Dharma.


Proyek ini dikerjakan oleh tiga orang mahasiswa sebagai tugas akhir (capstone project/skripsi).


Percakapan diakhiri dengan obrolan ringan mengenai jadwal acara wisuda di bulan Mei dan siswa yang mengenakan baju suporter futsal di lingkungan sekolah.

