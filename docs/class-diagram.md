# Dokumentasi Perancangan Class Diagram SIMONAKA
**Sistem Monitoring Akademik SMA Patra Dharma Balikpapan**

Dokumen ini memuat spesifikasi dan perancangan **Class Diagram (UML)** untuk sistem SIMONAKA. Perancangan ini didasarkan pada kebutuhan sistem yang tercatat pada [catatan.md](../catatan.md), implementasi komponen frontend, alur impor data pada [DataManagement.jsx](../src/pages/DataManagement.jsx), dan data model pada [src/data/](../src/data/).

---

## 1. Visualisasi Class Diagram (UML)

Diagram di bawah ini disusun menggunakan sintaks Mermaid UML standar yang didukung secara native oleh GitHub, VS Code Markdown Preview, dan berbagai markdown viewer.

```mermaid
classDiagram
    direction TB

    %% ==========================================
    %% ENUMERATIONS
    %% ==========================================
    class UserRole {
        <<enumeration>>
        MANAGEMENT
        TEACHER
        PARENT
        STUDENT
    }

    class Gender {
        <<enumeration>>
        L
        P
    }

    class Major {
        <<enumeration>>
        UMUM
        MIPA
        IPS
    }

    class SubjectCategory {
        <<enumeration>>
        MIPA
        IPS
        BAHASA
        UMUM
    }

    class AchievementLevel {
        <<enumeration>>
        SEKOLAH
        KOTA
        PROVINSI
        NASIONAL
        INTERNASIONAL
    }

    class DocumentType {
        <<enumeration>>
        E_IJAZAH
        HASIL_TKA
    }

    class ImportTarget {
        <<enumeration>>
        GRADES
        ATTENDANCE
        STUDENTS
    }

    class AttendanceSource {
        <<enumeration>>
        QR_SCAN
        MANUAL_INPUT
        EXCEL_IMPORT
    }

    %% ==========================================
    %% CORE USERS & ROLES
    %% ==========================================
    class User {
        <<abstract>>
        #String id
        #String username
        #String passwordHash
        #UserRole role
        #DateTime createdAt
        #DateTime updatedAt
        +login(username, password) Boolean
        +logout() void
        +resetPassword(newPassword) Boolean
    }

    class ManagementUser {
        -String name
        -String position
        +importAcademicData(file, type) ImportResult
        +viewSchoolOverview() SchoolOverview
        +manageDocumentLink(studentId, docType, url) Boolean
        +exportReportPDF(filterOptions) File
    }

    class Teacher {
        -String nip
        -String name
        -String title
        -String assignedClassId
        +inputGrades(classId, subjectId, file) void
        +inputAttendance(classId, file) void
        +viewClassSummary(classId) ClassReport
    }

    class Parent {
        -String name
        -String phone
        -String address
        +viewChildrenReports() List~StudentReport~
        +viewChildAchievements(studentId) AchievementList
        +contactHotlineTU() void
    }

    class Student {
        -String nis
        -String nisn
        -String name
        -Gender gender
        -String classId
        -String parentId
        -String status
        +calculateGPA(semesterId) Float
        +getAttendanceRate(semesterId) Float
        +getTotalReligiousPoints() Integer
        +getRankInClass() Integer
        +viewDocuments() List~DocumentLink~
    }

    %% ==========================================
    %% ACADEMIC STRUCTURE
    %% ==========================================
    class AcademicYear {
        -String id
        -String name
        -Boolean isActive
        +getSemesters() List~Semester~
    }

    class Semester {
        -String id
        -String academicYearId
        -String name
        -String label
        -Boolean isCurrent
    }

    class ClassRoom {
        -String id
        -String name
        -Integer gradeLevel
        -Major major
        -String academicYearId
        -String homeroomTeacherId
        +getClassAverage(subjectId, semesterId) Float
        +getStudentCount() Integer
        +getStudents() List~Student~
    }

    class Subject {
        -String id
        -String code
        -String name
        -SubjectCategory category
        -Float minPassingGrade
        +isLinearWithGrade(gradeLevel) Boolean
    }

    %% ==========================================
    %% GRADES & ATTENDANCE
    %% ==========================================
    class Grade {
        -String id
        -String studentId
        -String subjectId
        -String semesterId
        -Float dailyExamScore
        -Float midtermExamScore
        -Float finalExamScore
        -Float finalScore
        +calculateFinalScore() Float
        +getPredicate() String
        +isRemedialNeeded() Boolean
    }

    class Attendance {
        -String id
        -String studentId
        -String semesterId
        -String month
        -Integer totalWorkingDays
        -Integer hadir
        -Integer izin
        -Integer sakit
        -Integer alpha
        -AttendanceSource recordMethod
        +getAttendancePercentage() Float
        +hasExcessiveAbsence() Boolean
    }

    %% ==========================================
    %% ACHIEVEMENTS & DOCUMENTS
    %% ==========================================
    class NonAcademicAchievement {
        -String id
        -String studentId
        -String title
        -String category
        -AchievementLevel level
        -String rank
        -String organizer
        -Date date
        -String certificateUrl
        +hasCertificate() Boolean
    }

    class ReligiousAchievement {
        -String id
        -String studentId
        -String category
        -String title
        -Integer value
        -String unit
        -Integer points
        -Date date
        -String verifier
        -String reward
        +calculatePoints() Integer
        +determineRewardTier() String
    }

    class DocumentLink {
        -String id
        -String studentId
        -DocumentType type
        -String googleDriveUrl
        -String googleDriveFileId
        -Boolean isVerified
        -DateTime updatedAt
        +extractFileId() String
        +getDownloadUrl() String
        +getPreviewUrl() String
    }

    class DataImportLog {
        -String id
        -String uploaderId
        -ImportTarget targetType
        -String fileName
        -Integer totalRows
        -Integer validRows
        -Integer errorRows
        -String status
        -DateTime importedAt
        +parseFile(file) RawData
        +validateData(data) ValidationReport
        +commitBatchInsert() Boolean
    }

    %% ==========================================
    %% RELATIONSHIPS
    %% ==========================================
    %% Generalization (Inheritance)
    User <|-- ManagementUser
    User <|-- Teacher
    User <|-- Parent
    User <|-- Student

    %% Associations & Aggregations
    Parent "1" --> "1..*" Student : orang tua dari
    ClassRoom "1" o-- "1..*" Student : beranggotakan
    Teacher "1" -- "0..1" ClassRoom : wali kelas dari
    AcademicYear "1" *-- "2" Semester : terdiri atas
    ClassRoom "0..*" --> "1" AcademicYear : terdaftar pada

    Student "1" *-- "0..*" Grade : memiliki
    Subject "1" <-- "0..*" Grade : mata pelajaran
    Semester "1" <-- "0..*" Grade : periode semester

    Student "1" *-- "0..*" Attendance : rekap presensi
    Semester "1" <-- "0..*" Attendance : periode semester

    Student "1" *-- "0..*" NonAcademicAchievement : riwayat prestasi
    Student "1" *-- "0..*" ReligiousAchievement : capaian ibadah
    Student "1" *-- "0..*" DocumentLink : tautan dokumen

    ManagementUser "1" ..> "0..*" DataImportLog : memonitor & mengelola
    Teacher "1" ..> "0..*" DataImportLog : mengunggah berkas
```

---

## 2. Rincian Kamus Kelas (Class Dictionary)

### 2.1. Entitas Pengguna & Hak Akses

#### `User` (Abstract Class)
*Kelas dasar abstrak yang menyimpan data otentikasi seluruh aktor dalam sistem.*
- **Attributes:**
  - `# id: String` : Identifier unik pengguna (UUID / primary key).
  - `# username: String` : Nama akun unik untuk login.
  - `# passwordHash: String` : Kata sandi terenkripsi (BCrypt / Argon2).
  - `# role: UserRole` : Hak akses pengguna (`MANAGEMENT`, `TEACHER`, `PARENT`, `STUDENT`).
  - `# createdAt: DateTime` : Timestamp saat akun dibuat.
  - `# updatedAt: DateTime` : Timestamp terakhir pembaruan akun.
- **Methods:**
  - `+ login(username, password): Boolean` : Memverifikasi kredensial.
  - `+ logout(): void` : Mengakhiri sesi aktif pengguna.
  - `+ resetPassword(newPassword): Boolean` : Mengatur ulang kata sandi (dikelola oleh Tata Usaha).

#### `ManagementUser` (Inherits `User`)
*Mewakili pengguna dari pihak pengelola sekolah, seperti Kepala Sekolah dan Staf Tata Usaha.*
- **Attributes:**
  - `- name: String` : Nama lengkap beserta gelar pengelola.
  - `- position: String` : Jabatan formal (Kepala Sekolah, Bagian Kurikulum, Tata Usaha).
- **Methods:**
  - `+ importAcademicData(file, type): ImportResult` : Memproses file spreadsheet data nilai/absensi/siswa.
  - `+ viewSchoolOverview(): SchoolOverview` : Menampilkan ringkasan seluruh performa sekolah, top siswa, dan mapel rentan.
  - `+ manageDocumentLink(studentId, docType, url): Boolean` : Memperbarui tautan Google Drive E-Ijazah & TKA.
  - `+ exportReportPDF(filterOptions): File` : Menghasilkan berkas cetak rekapitulasi sekolah format PDF.

#### `Teacher` (Inherits `User`)
*Mewakili guru mata pelajaran atau wali kelas.*
- **Attributes:**
  - `- nip: String` : Nomor Induk Pegawai.
  - `- name: String` : Nama lengkap guru.
  - `- title: String` : Gelar akademik (S.Pd., M.Pd.).
  - `- assignedClassId: String` : ID kelas yang dibina bila bertugas sebagai wali kelas.
- **Methods:**
  - `+ inputGrades(classId, subjectId, file): void` : Mengunggah nilai mata pelajaran per kelas.
  - `+ inputAttendance(classId, file): void` : Mengunggah absensi siswa bulanan.
  - `+ viewClassSummary(classId): ClassReport` : Melihat ringkasan grafik kelas bimbingan.

#### `Parent` (Inherits `User`)
*Mewakili wali murid/orang tua yang memantau perkembangan akademik anak.*
- **Attributes:**
  - `- name: String` : Nama orang tua/wali murid.
  - `- phone: String` : Nomor kontak WhatsApp aktif.
  - `- address: String` : Alamat domisili.
- **Methods:**
  - `+ viewChildrenReports(): List<StudentReport>` : Mengambil laporan berkala seluruh anak yang terdaftar.
  - `+ viewChildAchievements(studentId): AchievementList` : Melihat catatan prestasi akademik, non-akademik, dan agama.
  - `+ contactHotlineTU(): void` : Mengakses pintasan kontak WhatsApp Tata Usaha sekolah.

#### `Student` (Inherits `User`)
*Mewakili siswa SMA Patra Dharma.*
- **Attributes:**
  - `- nis: String` : Nomor Induk Siswa internal sekolah.
  - `- nisn: String` : Nomor Induk Siswa Nasional unik (5 digit) yang digunakan untuk login.
  - `- name: String` : Nama lengkap siswa.
  - `- gender: Gender` : Jenis kelamin (`L` / `P`).
  - `- classId: String` : Foreign key ke `ClassRoom`.
  - `- parentId: String` : Foreign key ke `Parent`.
  - `- status: String` : Status siswa (`AKTIF`, `PINDAHAN`, `ALUMNI`).
- **Methods:**
  - `+ calculateGPA(semesterId): Float` : Menghitung nilai rata-rata pada semester tertentu.
  - `+ getAttendanceRate(semesterId): Float` : Menghitung persentase kehadiran bulanan/semester.
  - `+ getTotalReligiousPoints(): Integer` : Menghitung akumulasi poin pencapaian keagamaan.
  - `+ getRankInClass(): Integer` : Mendapatkan peringkat di kelas.
  - `+ viewDocuments(): List<DocumentLink>` : Mengakses tautan dokumen E-Ijazah dan Hasil TKA.

---

### 2.2. Struktur Akademik

#### `AcademicYear`
*Menampung periode kalender akademik sekolah.*
- **Attributes:**
  - `- id: String` : Kode tahun ajaran (contoh: `ay-2024`, `ay-2025`).
  - `- name: String` : Nama periode (contoh: `2024/2025`, `2025/2026`).
  - `- isActive: Boolean` : Menandai tahun ajaran yang sedang berjalan.
- **Methods:**
  - `+ getSemesters(): List<Semester>` : Mengambil relasi semester ganjil dan genap.

#### `Semester`
*Mewakili periode pembelajaran 6 bulan (Ganjil atau Genap).*
- **Attributes:**
  - `- id: String` : ID semester (contoh: `sem-2024-1`).
  - `- academicYearId: String` : Foreign key ke `AcademicYear`.
  - `- name: String` : Nama semester (`Ganjil` / `Genap`).
  - `- label: String` : Label tampilan (contoh: `Semester 1 — 2024/2025`).
  - `- isCurrent: Boolean` : Penanda semester aktif saat ini.

#### `ClassRoom`
*Mewakili rombongan belajar (rombel) di sekolah.*
- **Attributes:**
  - `- id: String` : ID kelas (contoh: `c-x-1`, `c-xi-1`).
  - `- name: String` : Nama kelas (`X-1`, `XI-1`, `XII-IPA-1`).
  - `- gradeLevel: Integer` : Tingkat kelas (`10`, `11`, `12`).
  - `- major: Major` : Peminatan jurusan (`UMUM`, `MIPA`, `IPS`).
  - `- academicYearId: String` : Foreign key ke `AcademicYear`.
  - `- homeroomTeacherId: String` : Foreign key ke wali kelas (`Teacher`).
- **Methods:**
  - `+ getClassAverage(subjectId, semesterId): Float` : Rata-rata nilai per mata pelajaran.
  - `+ getStudentCount(): Integer` : Total jumlah siswa di rombel.
  - `+ getStudents(): List<Student>` : Daftar seluruh siswa rombel.

#### `Subject`
*Mata pelajaran yang diajarkan di sekolah.*
- **Attributes:**
  - `- id: String` : Kode mata pelajaran (contoh: `sub-mat`, `sub-fis`).
  - `- code: String` : Kode resmi kurikulum (MTK, FIS, BIO).
  - `- name: String` : Nama mata pelajaran (Matematika, Fisika, Sejarah).
  - `- category: SubjectCategory` : Rumpun mapel (`MIPA`, `IPS`, `BAHASA`, `UMUM`).
  - `- minPassingGrade: Float` : Nilai Kriteria Ketuntasan Minimal (KKM).
- **Methods:**
  - `+ isLinearWithGrade(gradeLevel): Boolean` : Memastikan kesinambungan grafik perbandingan nilai dari fase umum (kelas 10) ke penjurusan (kelas 11-12).

---

### 2.3. Penilaian & Presensi

#### `Grade`
*Menampung evaluasi belajar siswa.*
- **Attributes:**
  - `- id: String` : Identifier nilai.
  - `- studentId: String` : Foreign key ke `Student`.
  - `- subjectId: String` : Foreign key ke `Subject`.
  - `- semesterId: String` : Foreign key ke `Semester`.
  - `- dailyExamScore: Float` : Nilai rata-rata tugas dan ujian harian.
  - `- midtermExamScore: Float` : Nilai Ujian Tengah Semester (Mid-Semester).
  - `- finalExamScore: Float` : Nilai Ujian Akhir Semester (UAS).
  - `- finalScore: Float` : Nilai akhir gabungan (skala 0 - 100).
- **Methods:**
  - `+ calculateFinalScore(): Float` : Menghitung bobot gabungan ujian harian, UTS, dan UAS.
  - `+ getPredicate(): String` : Mengonversi nilai ke predikat (`A`, `B`, `C`, `D`).
  - `+ isRemedialNeeded(): Boolean` : Memeriksa apakah nilai berada di bawah batas KKM.

#### `Attendance`
*Rekapitulasi kehadiran siswa.*
- **Attributes:**
  - `- id: String` : Identifier rekaman absensi.
  - `- studentId: String` : Foreign key ke `Student`.
  - `- semesterId: String` : Foreign key ke `Semester`.
  - `- month: String` : Periode bulan (contoh: `Jul 2024`, `Aug 2024`).
  - `- totalWorkingDays: Integer` : Jumlah hari efektif belajar dalam bulan berjalan.
  - `- hadir: Integer` : Jumlah hari hadir.
  - `- izin: Integer` : Jumlah hari izin.
  - `- sakit: Integer` : Jumlah hari sakit.
  - `- alpha: Integer` : Jumlah hari tanpa keterangan.
  - `- recordMethod: AttendanceSource` : Cara pengumpulan data (`QR_SCAN`, `EXCEL_IMPORT`, `MANUAL_INPUT`).
- **Methods:**
  - `+ getAttendancePercentage(): Float` : Persentase kehadiran (`hadir / totalWorkingDays * 100`).
  - `+ hasExcessiveAbsence(): Boolean` : Peringatan jika tingkat alpa melebihi batas toleransi.

---

### 2.4. Dokumen & Capaian Khusus Siswa

#### `NonAcademicAchievement`
*Catatan kejuaraan perlombaan dan kegiatan non-akademik siswa.*
- **Attributes:**
  - `- id: String` : Identifier prestasi.
  - `- studentId: String` : Foreign key ke `Student`.
  - `- title: String` : Judul kegiatan/kejuaraan.
  - `- category: String` : Bidang (`olahraga`, `seni`, `sains`, `organisasi`, `lainnya`).
  - `- level: AchievementLevel` : Tingkat capaian (`SEKOLAH`, `KOTA`, `PROVINSI`, `NASIONAL`, `INTERNASIONAL`).
  - `- rank: String` : Peringkat/capaian (Juara 1, Medali Emas, Peserta Terbaik).
  - `- organizer: String` : Lembaga penyelenggara lomba.
  - `- date: Date` : Tanggal pelaksanaan.
  - `- certificateUrl: String` : Tautan file sertifikat/piagam bukti lomba.
- **Methods:**
  - `+ hasCertificate(): Boolean` : Memvalidasi ketersediaan file piagam fisik/digital.

#### `ReligiousAchievement`
*Fitur khusus pencatatan capaian keagamaan Islam di SMA Patra Dharma.*
- **Attributes:**
  - `- id: String` : Identifier capaian keagamaan.
  - `- studentId: String` : Foreign key ke `Student`.
  - `- category: String` : Kategori (`hafalan` juz Al-Qur'an, `hadis`, `imam` salat, `lainnya`).
  - `- title: String` : Rincian capaian (misal: "Setoran Juz 30", "Kajian Hadis Arba'in").
  - `- value: Integer` : Kuantitas capaian (jumlah juz / hadis / frekuensi imam).
  - `- unit: String` : Satuan (`juz`, `hadis`, `kali`).
  - `- points: Integer` : Akumulasi poin penghargaan berdasarkan bobot unit.
  - `- date: Date` : Tanggal setoran atau pelaksanaan.
  - `- verifier: String` : Ustadz / Guru pembimbing yang memverifikasi.
  - `- reward: String` : Bentuk apresiasi atau piagam tahfidz yang diterima.
- **Methods:**
  - `+ calculatePoints(): Integer` : Menghitung poin (misal: 50 poin/juz, 2 poin/hadis, 10 poin/imam).
  - `+ determineRewardTier(): String` : Menentukan tingkat penghargaan (`Bintang Emas`, `Bintang Perak`, `Bintang Perunggu`).

#### `DocumentLink`
*Solusi tautan berkas resmi (E-Ijazah & Hasil TKA) yang terhubung ke Google Drive sekolah.*
- **Attributes:**
  - `- id: String` : Identifier tautan.
  - `- studentId: String` : Foreign key ke `Student`.
  - `- type: DocumentType` : Tipe berkas (`E_IJAZAH` / `HASIL_TKA`).
  - `- googleDriveUrl: String` : URL tautan dokumen di Google Drive sekolah.
  - `- googleDriveFileId: String` : ID berkas Google Drive untuk unduhan langsung.
  - `- isVerified: Boolean` : Status verifikasi oleh bagian tata usaha.
  - `- updatedAt: DateTime` : Tanggal terakhir tautan diperbarui.
- **Methods:**
  - `+ extractFileId(): String` : Mengekstrak ID berkas unik dari URL Google Drive.
  - `+ getDownloadUrl(): String` : Membuat URL unduhan langsung file dari Google Drive.
  - `+ getPreviewUrl(): String` : Menghasilkan URL tampilan pratinjau berkas.

#### `DataImportLog`
*Catatan audit dan eksekusi import spreadsheet (Excel & CSV) oleh pengelola sekolah.*
- **Attributes:**
  - `- id: String` : Identifier proses impor.
  - `- uploaderId: String` : Foreign key ke `User` (staf/guru pengunggah).
  - `- targetType: ImportTarget` : Jenis data yang diimpor (`GRADES`, `ATTENDANCE`, `STUDENTS`).
  - `- fileName: String` : Nama berkas yang diunggah (.xlsx / .csv).
  - `- totalRows: Integer` : Jumlah total baris data.
  - `- validRows: Integer` : Baris yang lolos validasi.
  - `- errorRows: Integer` : Baris yang memiliki galat format/rentang.
  - `- status: String` : Status proses (`SUCCESS`, `PARTIAL`, `FAILED`).
  - `- importedAt: DateTime` : Waktu eksekusi impor data.
- **Methods:**
  - `+ parseFile(file): RawData` : Membaca berkas menggunakan parser (ExcelJS / PapaParse).
  - `+ validateData(data): ValidationReport` : Memverifikasi kecocokan kolom, NIS, dan rentang skor (0-100).
  - `+ commitBatchInsert(): Boolean` : Menyimpan sekumpulan baris yang valid ke database utama.

---

## 3. Matriks Relasi & Kardinalitas (Relationships Matrix)

| Kelas Asal | Kardinalitas | Jenis Relasi | Kelas Tujuan | Keterangan Relasi |
| :--- | :---: | :---: | :---: | :--- |
| `User` | 1 | **Generalization** | `ManagementUser`, `Teacher`, `Parent`, `Student` | Pewarisan atribut autentikasi dasar |
| `Parent` | 1 | **Association** (`1` to `1..*`) | `Student` | Satu orang tua dapat memiliki 1 atau lebih anak yang bersekolah |
| `ClassRoom` | 1 | **Aggregation** (`1` to `1..*`) | `Student` | Sebuah kelas beranggotakan banyak siswa |
| `Teacher` | 1 | **Association** (`1` to `0..1`) | `ClassRoom` | Seorang guru dapat ditugaskan sebagai wali kelas untuk satu rombel |
| `AcademicYear` | 1 | **Composition** (`1` to `2`) | `Semester` | Satu tahun ajaran terdiri dari 2 semester (Ganjil & Genap) |
| `ClassRoom` | 0..* | **Association** (`0..*` to `1`) | `AcademicYear` | Kelas terafiliasi dengan tahun ajaran tertentu |
| `Student` | 1 | **Composition** (`1` to `0..*`) | `Grade` | Setiap siswa memiliki catatan nilai untuk berbagai mapel |
| `Subject` | 1 | **Association** (`1` to `0..*`) | `Grade` | Nilai mengacu pada satu mata pelajaran tertentu |
| `Semester` | 1 | **Association** (`1` to `0..*`) | `Grade` | Nilai tercatat pada semester tertentu |
| `Student` | 1 | **Composition** (`1` to `0..*`) | `Attendance` | Catatan rekap kehadiran bulanan terikat langsung pada siswa |
| `Semester` | 1 | **Association** (`1` to `0..*`) | `Attendance` | Rekap kehadiran tercatat dalam semester tertentu |
| `Student` | 1 | **Composition** (`1` to `0..*`) | `NonAcademicAchievement` | Riwayat kejuaraan dan sertifikat non-akademik siswa |
| `Student` | 1 | **Composition** (`1` to `0..*`) | `ReligiousAchievement` | Catatan hafalan Qur'an, hadis, dan imam salat siswa |
| `Student` | 1 | **Composition** (`1` to `0..*`) | `DocumentLink` | Tautan file Google Drive E-Ijazah & TKA milik siswa |
| `ManagementUser` | 1 | **Dependency** (`1` to `0..*`) | `DataImportLog` | Pengelola menjalankan proses audit & impor data massal |
| `Teacher` | 1 | **Dependency** (`1` to `0..*`) | `DataImportLog` | Guru mengunggah berkas template nilai/absensi |

---

## 4. Pemetaan Teknis ke Database Fisik (Rekomendasi Skema Relasional / Supabase)

Bila sistem dikembangkan ke tahap backend relasional (PostgreSQL di Supabase), kelas-kelas di atas dapat dipetakan menjadi tabel-tabel berikut:

```
users (id, username, password_hash, role, created_at, updated_at)
├── management_profiles (user_id, name, position)
├── teacher_profiles (user_id, nip, name, title)
├── parent_profiles (user_id, name, phone, address)
└── students (user_id, nis, nisn, name, gender, class_id, parent_id, status)

classes (id, name, grade_level, major, academic_year_id, homeroom_teacher_id)
academic_years (id, name, is_active)
semesters (id, academic_year_id, name, label, is_current)
subjects (id, code, name, category, min_passing_grade)

grades (id, student_id, subject_id, semester_id, daily_score, midterm_score, final_score)
attendances (id, student_id, semester_id, month, total_working_days, hadir, izin, sakit, alpha, record_method)

non_academic_achievements (id, student_id, title, category, level, rank, organizer, date, certificate_url)
religious_achievements (id, student_id, category, title, value, unit, points, date, verifier, reward)
document_links (id, student_id, type, google_drive_url, google_drive_file_id, is_verified, updated_at)
import_logs (id, uploader_id, target_type, file_name, total_rows, valid_rows, error_rows, status, imported_at)
```
