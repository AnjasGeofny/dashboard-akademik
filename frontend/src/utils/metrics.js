export const numberLabel = (value) =>
  value === null || value === undefined
    ? "Belum tersedia"
    : Number(value).toLocaleString("id-ID", { maximumFractionDigits: 1 });
export const studentColumns = [
  { key: "name", label: "Nama siswa" },
  { key: "nis", label: "NIS" },
  { key: "class_name", label: "Kelas" },
  { key: "average_score", label: "Rata-rata", render: numberLabel },
  { key: "attendance_percentage", label: "Kehadiran (%)", render: numberLabel },
  { key: "status", label: "Status", render: (v) => v || "Data belum lengkap" },
];
export function classChartData(rows) {
  return rows.map((row) => ({ ...row, classId: row.class_id }));
}
export function trendChartData(rows) {
  return rows.map((row) => ({
    ...row,
    semester: row.label,
    avg: row.average_score,
  }));
}
