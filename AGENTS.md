# AGENTS.md — Panduan untuk AI Agent

## Gambaran Proyek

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
├── hooks/             # useMediaQuery, useResizeObserver (responsivitas chart)
└── utils/
    ├── calculations.js # Seluruh logika agregasi/analitik (rata-rata, tren, distribusi, status siswa)
    ├── formatters.js   # formatNumber, formatPercentage, formatChange
    └── drive.js        # Validasi & ekstraksi ID tautan file Google Drive
```

### Peran & Hak Akses (penting)

Role: `management`, `student`. **Tidak ada role "parent" terpisah** — orang tua memakai akun siswa yang sama. `AuthContext` hanya pernah menetapkan dua role itu (dari `managementUsers` / `studentAccounts`); role `teacher` muncul di `allowedRoles` beberapa route dan Sidebar, **tapi belum ada kredensial guru** — tambahkan hanya bila akun teacher benar-benar diimplementasikan. Gating di `App.jsx` via `ProtectedRoute allowedRoles={[...]}`:

- `management`: semua route (`/`, `/academic`, `/attendance`, `/class`, `/students`, `/data-management`, dll.)
- `teacher` & `student`: `/documents`, `/achievements`
- `student`: `/my-dashboard` (ParentDashboard)

Saat menambah route baru, WAJIB bungkus dengan `ProtectedRoute` dan daftarkan role yang boleh akses.

### Lapisan Data

- Komponen **tidak boleh** menghitung agregasi sendiri — gunakan fungsi di `src/utils/calculations.js` (getter berprefix `get*`); tambahkan fungsi baru di sana bila belum ada.
- Status monitoring siswa ditentukan `getStudentStatus()`: `'Baik'` / `'Perlu Dipantau'` / `'Perlu Perhatian'` (ambang: nilai <70/78 atau kehadiran <75%/85%). Jangan hardcode status di komponen.
- Data disimpan dalam objek polos dengan field `snake_case` (mis. `student_id`, `class_id`, `semester_id`, `total_days`) — pertahankan konvensi ini saat menambah field.
- ID mengikuti pola: siswa `s-001`, kelas `c-x-1`/`c-xi-1`/`c-xii-1`, semester `sem-2024-1`, tahun ajaran `ay-2024`.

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
