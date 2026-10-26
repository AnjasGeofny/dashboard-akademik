/**
 * Data siswa dan pengguna SIMONAKA.
 *
 * Catatan Role:
 * - "student" = akun siswa. Satu akun per siswa, bisa diakses juga oleh orang tua.
 *   Tidak ada role "parent" terpisah; orang tua menggunakan akun siswa yang sama.
 * - "management" = akun pengelola (Kepala Sekolah, TU, Kurikulum): melihat
 *   seluruh dashboard dan mengelola data (impor, prestasi, dokumen).
 * - "teacher" = akun guru (tenaga kependidikan): melihat dashboard, tanpa
 *   hak kelola data.
 */

export const students = [
  // Kelas X-1
  { id: 's-001', name: 'Ahmad Rizki Pratama', class_id: 'c-x-1', parent_name: 'Bapak Pratama', gender: 'L', nis: '20240001' },
  { id: 's-002', name: 'Siti Nurhaliza', class_id: 'c-x-1', parent_name: 'Ibu Nurhaliza', gender: 'P', nis: '20240002' },
  { id: 's-003', name: 'Muhammad Faisal', class_id: 'c-x-1', parent_name: 'Bapak Faisal', gender: 'L', nis: '20240003' },
  { id: 's-004', name: 'Putri Amelia Sari', class_id: 'c-x-1', parent_name: 'Ibu Amelia', gender: 'P', nis: '20240004' },
  { id: 's-005', name: 'Dimas Arya Putra', class_id: 'c-x-1', parent_name: 'Bapak Arya', gender: 'L', nis: '20240005' },
  { id: 's-006', name: 'Anisa Rahma Dewi', class_id: 'c-x-1', parent_name: 'Ibu Rahma', gender: 'P', nis: '20240006' },
  { id: 's-007', name: 'Bayu Aditya Nugroho', class_id: 'c-x-1', parent_name: 'Bapak Nugroho', gender: 'L', nis: '20240007' },

  // Kelas X-2
  { id: 's-008', name: 'Rina Oktaviani', class_id: 'c-x-2', parent_name: 'Ibu Oktaviani', gender: 'P', nis: '20240008' },
  { id: 's-009', name: 'Hendra Saputra', class_id: 'c-x-2', parent_name: 'Bapak Saputra', gender: 'L', nis: '20240009' },
  { id: 's-010', name: 'Dewi Kartika Sari', class_id: 'c-x-2', parent_name: 'Ibu Kartika', gender: 'P', nis: '20240010' },
  { id: 's-011', name: 'Irfan Maulana', class_id: 'c-x-2', parent_name: 'Bapak Maulana', gender: 'L', nis: '20240011' },
  { id: 's-012', name: 'Nurul Hidayah', class_id: 'c-x-2', parent_name: 'Ibu Hidayah', gender: 'P', nis: '20240012' },
  { id: 's-013', name: 'Kevin Ramadhan', class_id: 'c-x-2', parent_name: 'Bapak Ramadhan', gender: 'L', nis: '20240013' },
  { id: 's-014', name: 'Lestari Wulandari', class_id: 'c-x-2', parent_name: 'Ibu Wulandari', gender: 'P', nis: '20240014' },

  // Kelas XI-1
  { id: 's-015', name: 'Reza Mahendra', class_id: 'c-xi-1', parent_name: 'Bapak Mahendra', gender: 'L', nis: '20230001' },
  { id: 's-016', name: 'Ayu Puspitasari', class_id: 'c-xi-1', parent_name: 'Ibu Puspita', gender: 'P', nis: '20230002' },
  { id: 's-017', name: 'Fajar Dwi Cahyo', class_id: 'c-xi-1', parent_name: 'Bapak Cahyo', gender: 'L', nis: '20230003' },
  { id: 's-018', name: 'Maharani Putri', class_id: 'c-xi-1', parent_name: 'Ibu Maharani', gender: 'P', nis: '20230004' },
  { id: 's-019', name: 'Galih Prasetya', class_id: 'c-xi-1', parent_name: 'Bapak Prasetya', gender: 'L', nis: '20230005' },
  { id: 's-020', name: 'Winda Safitri', class_id: 'c-xi-1', parent_name: 'Ibu Safitri', gender: 'P', nis: '20230006' },
  { id: 's-021', name: 'Rizky Febrianto', class_id: 'c-xi-1', parent_name: 'Bapak Febrianto', gender: 'L', nis: '20230007' },

  // Kelas XI-2
  { id: 's-022', name: 'Citra Melati', class_id: 'c-xi-2', parent_name: 'Ibu Melati', gender: 'P', nis: '20230008' },
  { id: 's-023', name: 'Ardiansyah', class_id: 'c-xi-2', parent_name: 'Bapak Ardiansyah', gender: 'L', nis: '20230009' },
  { id: 's-024', name: 'Fitri Handayani', class_id: 'c-xi-2', parent_name: 'Ibu Handayani', gender: 'P', nis: '20230010' },
  { id: 's-025', name: 'Yusuf Hakim', class_id: 'c-xi-2', parent_name: 'Bapak Hakim', gender: 'L', nis: '20230011' },
  { id: 's-026', name: 'Nabila Azzahra', class_id: 'c-xi-2', parent_name: 'Ibu Azzahra', gender: 'P', nis: '20230012' },
  { id: 's-027', name: 'Bagus Setiawan', class_id: 'c-xi-2', parent_name: 'Bapak Setiawan', gender: 'L', nis: '20230013' },

  // Kelas XII-1
  { id: 's-028', name: 'Dian Permata Sari', class_id: 'c-xii-1', parent_name: 'Ibu Permata', gender: 'P', nis: '20220001' },
  { id: 's-029', name: 'Eko Prasetyo Utomo', class_id: 'c-xii-1', parent_name: 'Bapak Utomo', gender: 'L', nis: '20220002' },
  { id: 's-030', name: 'Ratna Kumala Dewi', class_id: 'c-xii-1', parent_name: 'Ibu Kumala', gender: 'P', nis: '20220003' },
  { id: 's-031', name: 'Adi Nugraha', class_id: 'c-xii-1', parent_name: 'Bapak Nugraha', gender: 'L', nis: '20220004' },
  { id: 's-032', name: 'Mega Purnama', class_id: 'c-xii-1', parent_name: 'Ibu Purnama', gender: 'P', nis: '20220005' },
  { id: 's-033', name: 'Ilham Kurniawan', class_id: 'c-xii-1', parent_name: 'Bapak Kurniawan', gender: 'L', nis: '20220006' },
  { id: 's-034', name: 'Jasmine Aurelia', class_id: 'c-xii-1', parent_name: 'Ibu Aurelia', gender: 'P', nis: '20220007' },

  // Kelas XII-2
  { id: 's-035', name: 'Taufik Hidayat', class_id: 'c-xii-2', parent_name: 'Bapak Hidayat', gender: 'L', nis: '20220008' },
  { id: 's-036', name: 'Sari Indah Permata', class_id: 'c-xii-2', parent_name: 'Ibu Indah', gender: 'P', nis: '20220009' },
  { id: 's-037', name: 'Farhan Maulidi', class_id: 'c-xii-2', parent_name: 'Bapak Maulidi', gender: 'L', nis: '20220010' },
  { id: 's-038', name: 'Laila Nur Aisyah', class_id: 'c-xii-2', parent_name: 'Ibu Aisyah', gender: 'P', nis: '20220011' },
  { id: 's-039', name: 'Bima Sakti Wijaya', class_id: 'c-xii-2', parent_name: 'Bapak Wijaya', gender: 'L', nis: '20220012' },
  { id: 's-040', name: 'Nadia Rahmawati', class_id: 'c-xii-2', parent_name: 'Ibu Rahmawati', gender: 'P', nis: '20220013' },
  { id: 's-041', name: 'Oscar Darmawan', class_id: 'c-xii-2', parent_name: 'Bapak Darmawan', gender: 'L', nis: '20220014' },
  { id: 's-042', name: 'Putri Maharani', class_id: 'c-xii-2', parent_name: 'Ibu Maharani', gender: 'P', nis: '20220015' },
];

/**
 * Akun siswa untuk login. Satu akun per siswa; orang tua dan siswa
 * mengakses dashboard yang sama melalui akun ini.
 */
export const studentAccounts = [
  { id: 's-001', name: 'Ahmad Rizki Pratama', student_ids: ['s-001'], username: 'siswa', password: 'siswa123' },
];

/**
 * Data alumni (lulusan) untuk dokumen E-Ijazah/TKA. Bukan akun login;
 * `class_id` menunjukkan kelas terakhir sebelum lulus.
 */
export const alumni = [
  // Angkatan lulus 2024
  { id: 'al-001', name: 'Rizal Ananda Putra', class_id: 'c-xii-1', nis: '20210001', gender: 'L', graduation_year: 2024 },
  { id: 'al-002', name: 'Dewi Anggraini', class_id: 'c-xii-1', nis: '20210002', gender: 'P', graduation_year: 2024 },
  { id: 'al-003', name: 'Fajar Nugroho', class_id: 'c-xii-2', nis: '20210003', gender: 'L', graduation_year: 2024 },
  { id: 'al-004', name: 'Intan Permata Sari', class_id: 'c-xii-2', nis: '20210004', gender: 'P', graduation_year: 2024 },
  { id: 'al-005', name: 'Bagus Ramadhan', class_id: 'c-xii-1', nis: '20210005', gender: 'L', graduation_year: 2024 },
  { id: 'al-006', name: 'Nadia Kusuma', class_id: 'c-xii-2', nis: '20210006', gender: 'P', graduation_year: 2024 },
  { id: 'al-007', name: 'Arif Hidayat', class_id: 'c-xii-1', nis: '20210007', gender: 'L', graduation_year: 2024 },
  { id: 'al-008', name: 'Salsabila Putri', class_id: 'c-xii-2', nis: '20210008', gender: 'P', graduation_year: 2024 },

  // Angkatan lulus 2023
  { id: 'al-009', name: 'Andi Saputra', class_id: 'c-xii-1', nis: '20200001', gender: 'L', graduation_year: 2023 },
  { id: 'al-010', name: 'Maya Rahmawati', class_id: 'c-xii-2', nis: '20200002', gender: 'P', graduation_year: 2023 },
  { id: 'al-011', name: 'Doni Prasetyo', class_id: 'c-xii-1', nis: '20200003', gender: 'L', graduation_year: 2023 },
  { id: 'al-012', name: 'Fitriani Zahra', class_id: 'c-xii-2', nis: '20200004', gender: 'P', graduation_year: 2023 },
  { id: 'al-013', name: 'Rangga Wijaya', class_id: 'c-xii-1', nis: '20200005', gender: 'L', graduation_year: 2023 },
  { id: 'al-014', name: 'Tiara Ayu Lestari', class_id: 'c-xii-2', nis: '20200006', gender: 'P', graduation_year: 2023 },
];

export const managementUsers = [
  { id: 'm-001', name: 'Dr. Hj. Suryani, M.Pd.', role: 'Kepala Sekolah', username: 'admin', password: 'admin123' },
  { id: 'm-002', name: 'Bagian Kurikulum', role: 'Kurikulum', username: 'pengelola', password: 'pengelola123' },
];

/**
 * Akun guru: hanya melihat dashboard, tidak mengelola data.
 */
export const teacherUsers = [
  { id: 't-001', name: 'Bambang Sutrisno, S.Pd.', role: 'Guru', username: 'guru', password: 'guru123' },
];

// Kompatibilitas mundur: ekspor `parents` tetap berfungsi untuk kode lama yang belum diperbarui
export const parents = studentAccounts;
