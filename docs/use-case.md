# Use Case — SIMONAKA (Sistem Monitoring Akademik)

Dokumen ini mendefinisikan use case sistem SIMONAKA **berdasarkan implementasi aktual** di repositori ini (lihat `AGENTS.md` bagian *Peran & Hak Akses* dan `docs/class-diagram.md` untuk perancangan berorientasi objeknya). Gunakan dokumen ini sebagai bahan menggambar use case diagram pada laporan.

---

## 1. Aktor

| Aktor | Role di Sistem | Keterangan |
|---|---|---|
| **Pengelola** | `management` | Kepala Sekolah, Tata Usaha, Bagian Kurikulum. Akses penuh: semua halaman + kelola data. Akun demo: `admin`, `pengelola`. |
| **Guru** | `teacher` | Tenaga kependidikan/guru. Hanya dapat **melihat** seluruh dashboard; tidak bisa mengubah data. Akun demo: `guru`. |
| **Siswa** | `student` | Pemilik data. Melihat data dirinya sendiri (nilai, kehadiran, prestasi, dokumen). Login memakai akun siswa. |
| **Orang Tua** | `student` | **Tidak ada role terpisah** — menggunakan akun siswa yang sama (relasi generalisasi ke Siswa). |

> Catatan: autentikasi masih mock di sisi klien (frontend-only); use case menggambarkan perilaku sistem saat ini.

---

## 2. Diagram Use Case (sketsa referensi)

Sketsa di bawah adalah referensi untuk digambar ulang (aktor di luar boundary sistem, use case di dalam):

```mermaid
flowchart LR
    subgraph SIMONAKA["SIMONAKA — Dashboard Monitoring Akademik"]
        UC1(["Masuk / Keluar (Login)"])
        UC2(["Lihat Overview Sekolah"])
        UC3(["Lihat Performa Akademik"])
        UC4(["Lihat Rekap Kehadiran"])
        UC5(["Lihat Performa & Detail Kelas"])
        UC6(["Monitoring Siswa per Kelas"])
        UC7(["Lihat Detail Siswa"])
        UC8(["Kelola Prestasi & Pemantauan Ibadah"])
        UC9(["Lihat Prestasi Siswa"])
        UC10(["Kelola Tautan Dokumen (E-Ijazah/TKA)"])
        UC11(["Lihat & Unduh Dokumen"])
        UC12(["Impor Data CSV"])
        UC13(["Terima Notifikasi Monitoring"])
        UC14(["Lihat Dashboard Saya (Nilai & Kehadiran)"])
        UC15(["Pilih Kelas"])
        UC16(["Cari Siswa / Alumni"])
        UC17(["Pilih Angkatan Alumni"])
    end

    Pengelola[Pengelola]
    Guru[Guru]
    Siswa[Siswa]
    OrangTua[Orang Tua]

    Pengelola --> UC1
    Pengelola --> UC2
    Pengelola --> UC3
    Pengelola --> UC4
    Pengelola --> UC5
    Pengelola --> UC6
    Pengelola --> UC8
    Pengelola --> UC10
    Pengelola --> UC12
    Pengelola --> UC13

    Guru --> UC1
    Guru --> UC2
    Guru --> UC3
    Guru --> UC4
    Guru --> UC5
    Guru --> UC6
    Guru --> UC9
    Guru --> UC11

    Siswa --> UC1
    Siswa --> UC14
    Siswa --> UC9
    Siswa --> UC11

    OrangTua --> Siswa

    UC6 -. include .-> UC15
    UC8 -. include .-> UC15
    UC8 -. include .-> UC16
    UC9 -. include .-> UC15
    UC9 -. include .-> UC16
    UC10 -. include .-> UC15
    UC10 -. include .-> UC17
    UC11 -. include .-> UC15
    UC11 -. include .-> UC16
    UC11 -. include .-> UC17
```

**Konvensi saat menggambar ulang (UML standar):**
- Aktor digambar sebagai stick figure **di luar** kotak boundary sistem; Pengelola & Guru di kiri, Siswa & Orang Tua di kanan.
- Orang Tua → Siswa memakai panah **generalisasi** (segitiga kosong), bukan asosiasi biasa.
- Garis `include`/`extend` digambar sebagai panah putus-putus dengan stereotip `«include»` / `«extend»`, arah panah dari use case dasar ke use case yang disertakan.

---

## 3. Rincian Use Case

| ID | Use Case | Aktor | Deskripsi & Alur Utama | Relasi |
|---|---|---|---|---|
| UC-01 | Masuk / Keluar (Login) | Semua | Pengguna memasukkan username & kata sandi; sistem memvalidasi terhadap daftar akun (`students.js`) lalu mengarahkan ke dashboard sesuai role. Siswa → Dashboard Saya; lainnya → Overview. | — |
| UC-02 | Lihat Overview Sekolah | Pengelola, Guru | Menampilkan KPI sekolah (rata-rata nilai, kehadiran, standar pencapaian), tren per semester, distribusi nilai, dan ringkasan siswa yang perlu perhatian. | — |
| UC-03 | Lihat Performa Akademik | Pengelola, Guru | Analisis rata-rata per mata pelajaran, per jenjang, dan per kelas dengan filter tahun ajaran/semester. | — |
| UC-04 | Lihat Rekap Kehadiran | Pengelola, Guru | Rekapitulasi kehadiran (hadir/izin/sakit/alpha) per kelas dan jenjang, plus tren kehadiran per semester. | — |
| UC-05 | Lihat Performa & Detail Kelas | Pengelola, Guru | Daftar kelas dengan rata-rata nilai/kehadiran; klik kelas untuk melihat detail performa kelas terpilih. | — |
| UC-06 | Monitoring Siswa per Kelas | Pengelola, Guru | Pengguna memilih kelas lewat kartu kelas, lalu tabel siswa (rata-rata, kehadiran, status) tampil dengan pencarian nama dan filter status. | «include» Pilih Kelas |
| UC-07 | Lihat Detail Siswa | Pengelola, Guru | Dari tabel monitoring, klik baris siswa untuk melihat rincian nilai per mapel, tren, kehadiran, dan status pemantauan. | «include» Monitoring Siswa |
| UC-08 | Kelola Prestasi & Pemantauan Ibadah | Pengelola | Pilih kelas → cari siswa → tambah/hapus prestasi akademik & non-akademik, catat aktivitas keagamaan (hafalan, imam salat, poin ibadah). | «include» Pilih Kelas, «include» Cari Siswa; «extend» dari Lihat Prestasi |
| UC-09 | Lihat Prestasi Siswa | Pengelola, Guru, Siswa | Siswa melihat prestasi & pemantauan ibadahnya sendiri; pengelola/guru memilih kelas lalu siswa untuk melihat data yang sama. | «include» Pilih Kelas (pengelola/guru), «include» Cari Siswa |
| UC-10 | Kelola Tautan Dokumen (E-Ijazah/TKA) | Pengelola | Simpan/ubah tautan file Google Drive per siswa aktif (per kelas) atau per alumni (per angkatan). Validasi tautan Drive via `driveFileId()`. Tersimpan di browser (mode prototipe). | «include» Pilih Kelas (siswa aktif), «include» Pilih Angkatan Alumni; «extend» dari Lihat Dokumen |
| UC-11 | Lihat & Unduh Dokumen | Pengelola, Guru, Siswa | Siswa/orang tua melihat & mengunduh E-Ijazah dan hasil TKA miliknya; pengelola/guru memilih kelas/angkatan lalu siswa/alumni untuk melihat dokumennya. | «include» Cari Siswa/Alumni |
| UC-12 | Impor Data CSV | Pengelola | Unggah berkas CSV (nilai, kehadiran, siswa) memakai template; sistem memvalidasi format baris dan menampilkan pratinjau. (Baru mengubah state lokal, belum persisten.) | — |
| UC-13 | Terima Notifikasi Monitoring | Pengelola | Ikon lonceng Header menampilkan jumlah siswa "Perlu Perhatian"/"Perlu Dipantau" pada semester aktif. | — |
| UC-14 | Lihat Dashboard Saya (Nilai & Kehadiran) | Siswa (Orang Tua) | Menampilkan KPI anak (rata-rata, kehadiran, poin), tren nilai, nilai per mapel, rekap kehadiran, dan mapel yang perlu diperhatikan. | — |
| UC-15 | Pilih Kelas | (Use case pendukung) | Memilih kelas lewat kartu kelas (nama, jumlah siswa, wali kelas) sebelum daftar siswa tampil. | «include» dari UC-06, UC-08, UC-09, UC-10, UC-11 |
| UC-16 | Cari Siswa / Alumni | (Use case pendukung) | Pencarian nama/NIS dengan sorting dan pagination di dalam kelas/angkatan terpilih. | «include» dari UC-08, UC-09, UC-11 |
| UC-17 | Pilih Angkatan Alumni | (Use case pendukung) | Memilih angkatan lulusan lewat kartu tahun untuk menampilkan dokumen alumni. | «include» dari UC-10, UC-11 (mode alumni) |

---

## 4. Matriks Hak Akses per Fitur

| Fitur / Route | Pengelola | Guru | Siswa / Orang Tua |
|---|---|---|---|
| `/` Overview | ✓ | ✓ (lihat) | ✗ |
| `/academic` Performa Akademik | ✓ | ✓ (lihat) | ✗ |
| `/attendance` Kehadiran | ✓ | ✓ (lihat) | ✗ |
| `/class` + `/class/:id` Performa Kelas | ✓ | ✓ (lihat) | ✗ |
| `/students` + `/students/:id` Monitoring Siswa | ✓ | ✓ (lihat) | ✗ (redirect) |
| `/achievements` Prestasi | kelola | lihat semua siswa | milik sendiri |
| `/documents` Dokumen | kelola tautan | lihat semua | milik sendiri |
| `/data-management` Impor Data | ✓ | ✗ (redirect) | ✗ |
| `/my-dashboard` Dashboard Siswa | ✗ | ✗ | ✓ |

---

## 5. Skenario Utama (untuk narasi laporan)

**UC-01 Login — alur utama:**
1. Pengguna membuka halaman login.
2. Sistem menampilkan formulir username & kata sandi (plus kredensial demo).
3. Pengguna memasukkan kredensial dan menekan *Masuk*.
4. Sistem memvalidasi; bila valid, pengguna diarahkan ke dashboard sesuai role. Bila tidak, pesan "Username atau password salah".

**UC-06 Monitoring Siswa — alur utama:**
1. Pengelola/guru membuka halaman Monitoring Siswa.
2. Sistem menampilkan kartu kelas.
3. Pengguna memilih kelas.
4. Sistem menampilkan tabel siswa kelas tersebut (nama, rata-rata, kehadiran, status).
5. Pengguna dapat mencari nama, memfilter status, atau mengklik baris untuk detail siswa.

**UC-08 Kelola Prestasi — alur utama (khusus Pengelola):**
1. Pengelola membuka halaman Prestasi dan memilih kelas, lalu siswa.
2. Sistem menampilkan prestasi akademik/non-akademik dan pemantauan ibadah siswa.
3. Pengelola menekan tombol tambah/catat, mengisi formulir, menyimpan.
4. Sistem menyimpan catatan dan menampilkan notifikasi sukses. Guru hanya menjalani langkah 1–2 (lihat).

**UC-12 Impor Data CSV — alur utama (khusus Pengelola):**
1. Pengelola membuka Import Data dan memilih template (nilai/kehadiran/siswa).
2. Pengelola mengunggah berkas CSV.
3. Sistem memvalidasi format dan menampilkan pratinjau baris data.
4. Pengelola mengonfirmasi; data dimuat ke tampilan (state lokal — belum persisten).

---

## 6. Catatan Laporan

- Role *pengelola* mencakup Kepala Sekolah, TU, dan Kurikulum (satu role, banyak akun).
- Guru = tenaga kependidikan: semua fitur **lihat**, tanpa tombol kelola (prestasi, tautan dokumen, impor data).
- Orang tua tidak digambar sebagai aktor dengan use case sendiri; cukup generalisasi dari Siswa.
- Alumni bukan aktor (tidak punya login); kebutuhan dokumen alumni dilayani lewat UC-10/UC-11 oleh pengelola/guru.
