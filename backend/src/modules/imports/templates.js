export const academicSheets = {
  "Siswa dan Kelas": [
    "nis",
    "nama_lengkap",
    "nisn",
    "jenis_kelamin",
    "nama_orang_tua",
    "kode_kelas",
  ],
  "Nilai Rapor": ["nis", "kode_mapel", "nilai"],
  "Kehadiran Semester": ["nis", "hadir", "sakit", "alpa", "izin"],
};
export const downloadableKinds = ["academic", "alumni"];
export const templates = {
  academic: { columns: [...new Set(Object.values(academicSheets).flat())] },
  alumni: {
    table: "students",
    keys: ["nis"],
    columns: ["nis", "tahun_lulus", "nama_lengkap", "jenis_kelamin", "nisn"],
  },
  students: {
    table: "students",
    columns: ["nis", "nama_lengkap", "nisn", "jenis_kelamin", "nama_orang_tua"],
    keys: ["nis"],
  },
  enrollments: {
    table: "enrollments",
    columns: ["nis", "tahun_ajaran", "semester", "kode_kelas"],
    keys: ["student_id", "semester_id"],
  },
  subjects: {
    table: "subjects",
    columns: ["kode_mapel", "nama_mapel", "kategori"],
    keys: ["code"],
  },
  "class-subjects": {
    table: "class_subjects",
    columns: ["tahun_ajaran", "semester", "kode_kelas", "kode_mapel"],
    keys: ["class_id", "semester_id", "subject_id"],
  },
  grades: {
    table: "report_grades",
    columns: [
      "nis",
      "tahun_ajaran",
      "semester",
      "kode_kelas",
      "kode_mapel",
      "nilai",
    ],
    keys: ["student_id", "semester_id", "subject_id"],
  },
  attendance: {
    table: "attendance_monthly",
    columns: [
      "nis",
      "tahun_ajaran",
      "semester",
      "kode_kelas",
      "bulan",
      "hari_efektif",
      "hadir",
      "izin",
      "sakit",
      "alpa",
    ],
    keys: ["student_id", "semester_id", "month"],
  },
};
export function safeCell(value) {
  const s = String(value ?? "");
  return /^[\s]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}
