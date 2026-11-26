# AGENTS.md — Panduan untuk AI Agent

## Status implementasi backend (menggantikan asumsi prototipe di bawah)

Proyek sekarang menggunakan npm workspaces `frontend/` dan `backend/`. UI aktif mengakses Express `/api/v1`, PostgreSQL schema `app`, dan Supabase Storage privat. Asumsi frontend-only, akun demo, dan impor state lokal pada bagian historis di bawah tidak berlaku untuk aplikasi aktif.

- Source frontend berada di `frontend/src/`. App memakai halaman `LiveOverview`, `LiveStudent`, `LiveRecords`, `LiveImports`, dan `Accounts`; halaman/data prototipe lama belum dihapus, tetapi tidak menjadi fallback produksi.
- Auth berasal dari server: cookie sesi, CSRF, konfirmasi kata sandi pengelola untuk perubahan akun, dan kepemilikan siswa. Jangan memasukkan password/API key ke frontend atau menghidupkan login demo.
- Agregasi aktif berada di view `backend/migrations/002_analytics.sql` dan modul `backend/src/modules/analytics/`. `frontend/src/utils/metrics.js` hanya membentuk data presentasi. Setiap mutasi data memperbarui `data_revision` dan audit dalam transaksi.
- Migrasi berurutan di `backend/migrations/`. Jangan mengedit migrasi yang sudah diterapkan; tambahkan file baru. Kredensial migrasi tidak dipasang di runtime web produksi.
- `npm run dev`: backend; `npm run dev:frontend`: Vite; `npm run build`: frontend; `npm run lint`: dua workspace; `npm test`: suite Node. Isi `TEST_DATABASE_URL` agar integrasi PostgreSQL tidak dilewati.
- Referensi implementasi: `README.md`, `docs/backend-architecture.md`, `docs/operations.md`, `docs/backend-verification.md`, dan `docs/openapi.json`. Pertahankan JavaScript, D3, token tema, Bahasa Indonesia, dan role yang sama.

## Gambaran Proyek historis

**SIMONAKA** (Sistem Monitoring Akademik) — dashboard web untuk SMA Patra Dharma Balikpapan. Proyek ini **frontend-only**: seluruh data masih berupa mock statis di `src/data/`, autentikasi berjalan di sisi klien saja, belum ada backend/database (rencana ke depan: Supabase/Firebase, lihat `catatan.md`). Spesifikasi kebutuhan ada di `catatan.md` (notulen) dan `docs/class-diagram.md` (perancangan UML).

## Stack

- **React 19 + Vite 8**, JavaScript murni (`.jsx`, **bukan TypeScript**) — jangan menambahkan TS
- **react-router-dom v7** — routing SPA di `src/App.jsx`
- **Tailwind CSS v4** — konfigurasi CSS-first via `@theme` di `src/index.css` (tidak ada `tailwind.config.js`)
- **D3 v7** — semua chart custom di `src/components/charts/` (tidak memakai library chart)
- **lucide-react** — ikon
- **papaparse** — impor CSV di halaman DataManagement
- **Linter**: oxlint (`npm run lint`), plugin `react` + `oxc`; `react/rules-of-hooks` = error

## Perintah

```bash
npm run dev       # dev server Vite
npm run build     # build produksi
npm run preview   # preview hasil build
npm run lint      # oxlint
```

Tidak ada test suite. Verifikasi perubahan: `npm run lint` + smoke manual via `npm run dev`.

## Struktur & Arsitektur

```
src/
├── App.jsx            # Routing + ProtectedRoute (role gating)
├── main.jsx           # Entry (StrictMode)
├── index.css          # Tailwind v4 @theme: palet warna resmi sekolah + font Poppins
├── context/
│   ├── AuthContext    # Login/logout stateless, cek ke data/students.js
│   └── FilterContext  # Filter global: academicYear, semester, gradeLevel, classId, subjectId
├── data/              # Mock data (students, grades, attendance, classes, subjects, academicYears, achievements)
├── pages/             # Satu file per halaman
├── components/
│   ├── layout/        # MainLayout, Sidebar, Header, MobileNav
│   ├── filters/       # FilterBar, FilterSelect
│   ├── tables/        # DataTable, StatusBadge
│   ├── cards/         # KPICard
│   └── charts/        # BarChart, LineChart, DonutChart, dll (D3 manual)
├── hooks/             # useResizeObserver (responsivitas chart)
└── utils/
    ├── calculations.js # Seluruh logika agregasi/analitik (rata-rata, tren, distribusi, status siswa)
    ├── formatters.js   # formatNumber, formatPercentage, formatChange
    └── drive.js        # Validasi & ekstraksi ID tautan file Google Drive
```

### Peran & Hak Akses (penting)

Role: `management`, `teacher`, `student`. **Tidak ada role "parent" terpisah** — orang tua memakai akun siswa yang sama. `AuthContext` menetapkan role dari data akun di `src/data/students.js` (`managementUsers` / `teacherUsers` / `studentAccounts`). Gating di `App.jsx` via `ProtectedRoute allowedRoles={[...]}`:

- `management` (pengelola: Kepala Sekolah/TU/Kurikulum): semua route termasuk `/data-management`, kelola prestasi (`Achievements`) dan tautan dokumen (`Documents`). Login demo: `admin`/`admin123` dan `pengelola`/`pengelola123` (keduanya role `management`).
- `teacher` (guru/tenaga kependidikan): semua halaman view (`/`, `/academic`, `/attendance`, `/class`, `/students`, `/class/:classId`, `/students/:studentId`, `/documents`, `/achievements`) **tanpa** `/data-management`, dan di Prestasi/Dokumen hanya bisa melihat (tanpa tombol tambah/hapus/simpan tautan).
- `student`: `/my-dashboard` (ParentDashboard), `/documents`, `/achievements` (hanya data siswa sendiri).

Saat menambah route baru, WAJIB bungkus dengan `ProtectedRoute` dan daftarkan role yang boleh akses.

### Lapisan Data

- Komponen **tidak boleh** menghitung agregasi sendiri — gunakan fungsi di `src/utils/calculations.js` (getter berprefix `get*`); tambahkan fungsi baru di sana bila belum ada.
- Status monitoring siswa ditentukan `getStudentStatus()`: `'Baik'` / `'Perlu Dipantau'` / `'Perlu Perhatian'` (ambang: nilai <70/78 atau kehadiran <75%/85%). Jangan hardcode status di komponen.
- Data disimpan dalam objek polos dengan field `snake_case` (mis. `student_id`, `class_id`, `semester_id`, `total_days`) — pertahankan konvensi ini saat menambah field.
- ID mengikuti pola: siswa `s-001`, alumni `al-001` (lihat `alumni` di `src/data/students.js`; punya `graduation_year`, bukan akun login), kelas `c-x-1`/`c-xi-1`/`c-xii-1`, semester `sem-2024-1`, tahun ajaran `ay-2024`.

### Chart (D3)

Chart D3 manual di `src/components/charts/`, dibungkus `ChartContainer` + `useResizeObserver` untuk responsivitas. Perubahan chart harus tetap menghormati: cleanup event listener D3 di `useEffect`, dan responsif terhadap resize container.

## Konvensi

- **Bahasa Indonesia** untuk semua teks UI, komentar, dan nama label. Penamaan kode (variabel/fungsi/komponen) tetap bahasa Inggris.
- Komponen: `PascalCase.jsx`, ekspor default; utilitas (`utils/`): `camelCase`, named export; hooks: `camelCase`, **default export** (ikuti `useMediaQuery`/`useResizeObserver`).
- Warna: gunakan token tema dari `src/index.css` (mis. `bg-primary`, `text-accent`, `bg-success-light`) — palet identitas resmi sekolah (primary `#003572`, accent `#f5b731`, font Poppins). Jangan hardcode nilai warna baru; token status: `success`/`warning`/`danger` dipetakan lewat `getStatusColor()`.
- Ikon selalu dari `lucide-react`, bukan emoji/SVG inline.
- Hook konteks harus dipakai lewat `useAuth()` / `useFilters()` (keduanya melempar error bila di luar Provider) — jangan akses context mentah.

## Batasan & Risiko (jangan dilanggar diam-diam)

- **Autentikasi client-side dengan password plaintext** di `src/data/students.js` — ini mock yang disadari; redesign auth menunggu backend. Jangan menambah "keamanan tiruan" tanpa instruksi eksplisit.
- Data impur CSV di `DataManagement.jsx` baru mengubah state lokal, belum persisten — jangan klaim sebaliknya.
- Penyimpanan dokumen (E-Ijazah/TKA) hanya berupa tautan Google Drive; validasi tautan lewat `driveFileId()` di `utils/drive.js` (hanya `https://drive.google.com/file/d/...`, `/open`, `/uc`).
- `README.md` masih template default Vite — bukan sumber kebenaran proyek ini.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.codex/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.codex/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.codex/skills/antislop-copywriting/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.codex/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.codex/skills/antislop-code/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
