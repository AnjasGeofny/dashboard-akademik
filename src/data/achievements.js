/**
 * Data prestasi siswa (dummy).
 * - academic: riwayat prestasi akademik (peringkat kelas, olimpiade akademik, dsb).
 * - nonAcademic: riwayat prestasi non-akademik (lomba olahraga, seni, organisasi, dll) beserta sertifikat.
 * - religious: catatan pemantauan keagamaan Islam (hafalan juz, hadis, imam salat) — bukan prestasi,
 *   melainkan fitur monitoring/pemantauan aktivitas ibadah siswa.
 */

/* ========================= PRESTASI AKADEMIK ========================= */

export const academicCategories = [
  { id: 'olimpiade', label: 'Olimpiade & Kompetisi Sains' },
  { id: 'peringkat', label: 'Peringkat Kelas / Sekolah' },
  { id: 'karya-ilmiah', label: 'Karya Tulis Ilmiah' },
  { id: 'lainnya', label: 'Akademik Lainnya' },
];

export const academicAchievements = [
  { id: 'aa-001', student_id: 's-001', title: 'Olimpiade Sains Nasional — Matematika', category: 'olimpiade', level: 'Provinsi', rank: 'Medali Perak', organizer: 'Puspresnas Kemendikdasmen', date: '2026-05-22', certificate: { type: 'demo', name: 'Sertifikat (contoh demo)' } },
  { id: 'aa-002', student_id: 's-001', title: 'Peringkat 1 Paralel Kelas X', category: 'peringkat', level: 'Sekolah', rank: 'Juara 1', organizer: 'SMA Patra Dharma', date: '2026-06-30', certificate: null },
  { id: 'aa-003', student_id: 's-002', title: 'Lomba Karya Tulis Ilmiah Pelajar', category: 'karya-ilmiah', level: 'Kota', rank: 'Juara 2', organizer: 'Dinas Pendidikan Kota Balikpapan', date: '2026-04-10', certificate: { type: 'demo', name: 'Sertifikat (contoh demo)' } },
  { id: 'aa-004', student_id: 's-015', title: 'Olimpiade Fisika Antar-SMA', category: 'olimpiade', level: 'Kota', rank: 'Juara 3', organizer: 'SMAN 1 Balikpapan', date: '2026-03-15', certificate: { type: 'demo', name: 'Sertifikat (contoh demo)' } },
  { id: 'aa-005', student_id: 's-028', title: 'Kompetisi Debat Bahasa Inggris (NSDC)', category: 'lainnya', level: 'Kota', rank: 'Juara 1', organizer: 'Puspresnas', date: '2026-02-20', certificate: null },
];

/* ========================= PRESTASI NON-AKADEMIK ========================= */

export const nonAcademicCategories = [
  { id: 'olahraga', label: 'Olahraga' },
  { id: 'seni', label: 'Seni & Budaya' },
  { id: 'organisasi', label: 'Organisasi & Kepemimpinan' },
  { id: 'lainnya', label: 'Lainnya' },
];

export const achievementLevels = ['Sekolah', 'Kota', 'Provinsi', 'Nasional', 'Internasional'];

const demoCertificate = { type: 'demo', name: 'Sertifikat (contoh demo)' };

export const nonAcademicAchievements = [
  { id: 'na-001', student_id: 's-001', title: 'Lomba Futsal Pelajar Antar-SMA', category: 'olahraga', level: 'Kota', rank: 'Juara 1', organizer: 'Dispora Kota Balikpapan', date: '2026-08-17', certificate: demoCertificate },
  { id: 'na-002', student_id: 's-001', title: 'Festival Kaligrafi Pelajar', category: 'seni', level: 'Sekolah', rank: 'Juara 2', organizer: 'OSIS SMA Patra Dharma', date: '2026-03-10', certificate: null },
  { id: 'na-003', student_id: 's-001', title: 'Latihan Dasar Kepemimpinan Siswa (LDKS)', category: 'organisasi', level: 'Sekolah', rank: 'Peserta Terbaik', organizer: 'SMA Patra Dharma', date: '2025-11-02', certificate: demoCertificate },
  { id: 'na-004', student_id: 's-002', title: 'Lomba Paduan Suara Pelajar', category: 'seni', level: 'Provinsi', rank: 'Juara 3', organizer: 'Dinas Pendidikan Kaltim', date: '2026-04-14', certificate: demoCertificate },
  { id: 'na-005', student_id: 's-015', title: 'Kejuaraan Bulu Tangkis Pelajar', category: 'olahraga', level: 'Nasional', rank: 'Juara Harapan 1', organizer: 'PBSI', date: '2026-07-01', certificate: demoCertificate },
];

/* ========================= PEMANTAUAN KEAGAMAAN ========================= */

/**
 * Catatan pemantauan kegiatan keagamaan Islam.
 * Ini BUKAN bagian dari "prestasi", melainkan fitur monitoring/pemantauan
 * aktivitas ibadah siswa yang beragama Islam.
 */
export const religiousCategories = [
  { id: 'hafalan', label: 'Hafalan Al-Qur\'an', unit: 'juz', pointsPerUnit: 50 },
  { id: 'hadis', label: 'Membaca Hadis', unit: 'hadis', pointsPerUnit: 2 },
  { id: 'imam', label: 'Imam Salat', unit: 'kali', pointsPerUnit: 10 },
  { id: 'lainnya', label: 'Kegiatan Keagamaan Lain', unit: 'kegiatan', pointsPerUnit: 15 },
];

/** Tingkatan reward berdasarkan total poin keagamaan. */
export const rewardTiers = [
  { id: 'emas', label: 'Bintang Emas', minPoints: 600 },
  { id: 'perak', label: 'Bintang Perak', minPoints: 300 },
  { id: 'perunggu', label: 'Bintang Perunggu', minPoints: 100 },
];

export const religiousAchievements = [
  { id: 'ra-001', student_id: 's-001', category: 'hafalan', title: 'Setoran hafalan Juz 30 (An-Naba – An-Nas)', value: 1, date: '2025-09-15', verifier: 'Ust. Hasan Basri', reward: 'Piagam Tahfidz Juz 30' },
  { id: 'ra-002', student_id: 's-001', category: 'hafalan', title: 'Setoran hafalan Juz 29 (Al-Mulk – Al-Mursalat)', value: 1, date: '2026-01-20', verifier: 'Ust. Hasan Basri', reward: 'Piagam Tahfidz Juz 29' },
  { id: 'ra-003', student_id: 's-001', category: 'hafalan', title: 'Setoran hafalan Juz 28 (Al-Mujadilah – At-Tahrim)', value: 1, date: '2026-06-05', verifier: 'Ust. Hasan Basri', reward: 'Piagam Tahfidz Juz 28' },
  { id: 'ra-004', student_id: 's-001', category: 'hadis', title: 'Membaca & memahami Hadis Arba\'in An-Nawawi', value: 42, date: '2026-04-11', verifier: 'Ust. Ridwan', reward: 'Sertifikat Hadis Arba\'in' },
  { id: 'ra-005', student_id: 's-001', category: 'hadis', title: 'Kajian hadis pilihan Riyadhus Shalihin (Bab Adab)', value: 25, date: '2026-08-29', verifier: 'Ust. Ridwan', reward: '' },
  { id: 'ra-006', student_id: 's-001', category: 'imam', title: 'Imam salat Zuhur berjamaah di masjid sekolah', value: 8, date: '2026-09-12', verifier: 'Ust. Hasan Basri', reward: 'Apresiasi Imam Muda' },
  { id: 'ra-007', student_id: 's-001', category: 'imam', title: 'Imam salat Tarawih kegiatan Pesantren Ramadan', value: 3, date: '2026-02-25', verifier: 'Panitia PHBI', reward: '' },
  { id: 'ra-008', student_id: 's-001', category: 'lainnya', title: 'Muazin salat Jumat sekolah', value: 4, date: '2026-09-26', verifier: 'Takmir Masjid Sekolah', reward: '' },
  { id: 'ra-009', student_id: 's-002', category: 'hafalan', title: 'Setoran hafalan Juz 30', value: 1, date: '2026-03-03', verifier: 'Ustzh. Aminah', reward: 'Piagam Tahfidz Juz 30' },
  { id: 'ra-010', student_id: 's-002', category: 'hadis', title: 'Hadis Arba\'in An-Nawawi', value: 20, date: '2026-05-18', verifier: 'Ustzh. Aminah', reward: '' },
  { id: 'ra-011', student_id: 's-015', category: 'imam', title: 'Imam salat Duha berjamaah', value: 12, date: '2026-08-08', verifier: 'Ust. Ridwan', reward: 'Apresiasi Imam Muda' },
];
