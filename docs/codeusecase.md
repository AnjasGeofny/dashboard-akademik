# PlantUML — Use Case Diagram SIMONAKA

Kode siap paste ke PlantUML (plantuml.com/plantuml, extension VS Code PlantUML, atau PlantText). Diagram dibuat dari `docs/use-case.md` dan mengikuti implementasi aktual sistem (3 role; orang tua = generalisasi Siswa; alumni bukan aktor).

**Pilihan tampilan:**
- Diagram lengkap → gunakan **Blok 1**.
- Diagram sederhana untuk laporan (use case utama saja) → gunakan **Blok 2**.

---

## Blok 1 — Diagram Lengkap

```plantuml
@startuml usecase-simonaka
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome
skinparam shadowing false
skinparam usecase {
  BackgroundColor #FFFFFF
  BorderColor #003572
  ArrowColor #003572
}
skinparam actor {
  BackgroundColor #F5B731
  BorderColor #003572
}
title Use Case Diagram — SIMONAKA\nSistem Monitoring Akademik SMA Patra Dharma Balikpapan

actor "Pengelola\n(KS / TU / Kurikulum)" as Pengelola
actor "Guru\n(Tenaga Kependidikan)" as Guru
actor "Siswa" as Siswa
actor "Orang Tua" as OrangTua

OrangTua --|> Siswa

rectangle "SIMONAKA — Dashboard Monitoring Akademik" {
  usecase "Masuk / Keluar Sistem" as UC1
  usecase "Lihat Overview Sekolah" as UC2
  usecase "Lihat Performa Akademik" as UC3
  usecase "Lihat Rekap Kehadiran" as UC4
  usecase "Lihat Performa &\nDetail Kelas" as UC5
  usecase "Monitoring Siswa\nper Kelas" as UC6
  usecase "Lihat Detail Siswa" as UC7
  usecase "Kelola Prestasi &\nPemantauan Ibadah" as UC8
  usecase "Lihat Prestasi Siswa" as UC9
  usecase "Kelola Tautan Dokumen\n(E-Ijazah / TKA)" as UC10
  usecase "Lihat & Unduh Dokumen" as UC11
  usecase "Impor Data CSV" as UC12
  usecase "Terima Notifikasi\nMonitoring" as UC13
  usecase "Lihat Dashboard Saya\n(Nilai & Kehadiran)" as UC14
  usecase "Pilih Kelas" as UC15
  usecase "Cari Siswa / Alumni" as UC16
  usecase "Pilih Angkatan Alumni" as UC17
}

' ===== Asosiasi aktor =====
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

' ===== Relasi include / extend =====
UC6 .> UC15 : <<include>>
UC6 .> UC16 : <<include>>
UC7 .> UC6 : <<include>>
UC8 .> UC15 : <<include>>
UC8 .> UC16 : <<include>>
UC8 .> UC9 : <<extend>>
UC9 .> UC15 : <<include>>\n(pengelola/guru)
UC9 .> UC16 : <<include>>
UC10 .> UC15 : <<include>>\n(siswa aktif)
UC10 .> UC17 : <<include>>\n(alumni)
UC11 .> UC15 : <<include>>\n(siswa aktif)
UC11 .> UC17 : <<include>>\n(alumni)
UC11 .> UC16 : <<include>>
@enduml
```

---

## Blok 2 — Diagram Sederhana (use case utama)

```plantuml
@startuml usecase-simonaka-simple
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false
title Use Case Diagram — SIMONAKA (Ringkas)

actor "Pengelola\n(KS / TU / Kurikulum)" as Pengelola
actor "Guru\n(Tenaga Kependidikan)" as Guru
actor "Siswa" as Siswa
actor "Orang Tua" as OrangTua

OrangTua --|> Siswa

rectangle "SIMONAKA" {
  usecase "Masuk / Keluar Sistem" as UC1
  usecase "Melihat Dashboard\nMonitoring Sekolah\n(Overview, Akademik,\nKehadiran, Kelas)" as UC2
  usecase "Monitoring Siswa\n& Detail Siswa" as UC3
  usecase "Mengelola Prestasi &\nPemantauan Ibadah" as UC4
  usecase "Mengelola & Melihat\nDokumen\n(E-Ijazah / TKA)" as UC5
  usecase "Mengimpor Data CSV" as UC6
  usecase "Lihat Dashboard Saya\n(Nilai & Kehadiran)" as UC7
}

Pengelola --> UC1
Pengelola --> UC2
Pengelola --> UC3
Pengelola --> UC4
Pengelola --> UC5
Pengelola --> UC6

Guru --> UC1
Guru --> UC2
Guru --> UC3
Guru --> UC5

Siswa --> UC1
Siswa --> UC7
Siswa --> UC5

note bottom of UC4
  Hanya Pengelola yang dapat
  menambah/menghapus data.
  Guru hanya melihat.
end note
@enduml
```

---

## Catatan Penggunaan

- `left to right direction` membuat aktor di kiri dan sistem di kanan — layout standar use case diagram. Hapus baris ini kalau mau layout atas-bawah.
- `OrangTua --|> Siswa` adalah **generalisasi** (panah segitiga): orang tua mewarisi seluruh use case Siswa karena memakai akun yang sama.
- `skinparam actorStyle awesome` menggambar aktor sebagai stick figure modern; ganti ke `skinparam actorStyle stickman` bila dosen minta gaya klasik.
- Warna `#003572` (biru) dan `#F5B731` (emas) mengikuti palet resmi sekolah.
- Relasi `<<include>>` menandakan use case pendukung yang pasti dijalankan (mis. Pilih Kelas sebelum melihat daftar siswa); `<<extend>>` dipakai untuk Kelola Prestasi yang memperluas Lihat Prestasi khusus pengelola.
- Alumni **tidak digambar sebagai aktor** (tidak punya login); dokumen alumni dilayani Pengelola/Guru lewat "Pilih Angkatan Alumni".
