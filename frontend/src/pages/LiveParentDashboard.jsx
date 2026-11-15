import { useState } from "react";
import {
  Award,
  CalendarCheck,
  AlertTriangle,
  BookOpen,
  CircleCheck,
  TriangleAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFilters } from "../context/FilterContext";
import useApi from "../hooks/useApi";
import ApiState from "../components/ApiState";
import KPICard from "../components/cards/KPICard";
import StudentAvatar from "../components/cards/StudentAvatar";
import StudentAttendanceCard from "../components/cards/StudentAttendanceCard";
import StudentSemesterFilter from "../components/filters/StudentSemesterFilter";
import StatusBadge from "../components/tables/StatusBadge";
import ChartContainer from "../components/charts/ChartContainer";
import LineChart from "../components/charts/LineChart";
import BarChart from "../components/charts/BarChart";
import ServerTable from "../components/ServerTable";
import { numberLabel, trendChartData } from "../utils/metrics";
import { getStudentDashboardView } from "../utils/studentDashboard";

function DashboardContent({ data, semester }) {
  const [subject, setSubject] = useState("");
  const {
    history,
    scores,
    weakSubjects,
    highestSubject,
    lowestSubject,
    subjectOptions,
  } = getStudentDashboardView(data);
  const summary = data.summary,
    period = history.find((row) => row.semesterId === semester);
  const series = subject
    ? data.subject_series
        .filter((row) => row.code === subject)
        .map((row) => ({ semester: row.label, avg: row.score }))
    : trendChartData(data.series);
  const hasData =
    summary && (summary.subjects_recorded > 0 || summary.months_recorded > 0);
  const status = summary?.status;
  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard Saya</h1>
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <StudentAvatar student={data.student} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-text-secondary">Selamat datang!</p>
            <h2 className="break-words text-xl font-bold text-text-primary">
              {data.student.name}
            </h2>
            <p className="mt-0.5 text-sm text-text-secondary">
              {summary?.class_name
                ? `Kelas ${summary.class_name} pada semester pilihan`
                : "Belum terdaftar pada semester ini"}{" "}
              · NIS: {data.student.nis}
            </p>
          </div>
          <StatusBadge status={status} />
        </div>
      </section>
      <StudentSemesterFilter semesterId={semester} history={history} />
      {!hasData ? (
        <p className="py-8 text-center text-sm text-text-secondary">
          Nilai dan kehadiran pada semester ini belum tersedia.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KPICard
              title="Rata-rata Nilai"
              value={numberLabel(summary.average_score)}
              icon={Award}
            />
            <KPICard
              title="Nilai Tertinggi"
              value={numberLabel(summary.highest_score)}
              icon={Award}
              color="success"
            />
            <KPICard
              title="Kehadiran"
              value={
                summary.attendance_percentage === null
                  ? "Belum tersedia"
                  : `${numberLabel(summary.attendance_percentage)}%`
              }
              icon={CalendarCheck}
              color="accent"
            />
            <KPICard
              title="Status Monitoring"
              value={status || "Data belum lengkap"}
              icon={AlertTriangle}
              color={
                status === "Perlu Perhatian"
                  ? "danger"
                  : status === "Perlu Dipantau"
                    ? "warning"
                    : status === "Baik"
                      ? "success"
                      : "primary"
              }
            />
          </div>
          <p className="text-xs text-text-secondary">
            Nilai tercatat {summary.subjects_recorded} dari{" "}
            {summary.subjects_expected} mapel · Kehadiran tersedia untuk{" "}
            {summary.months_recorded} bulan.
          </p>
          <section className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center gap-2">
              <BookOpen size={18} className="text-primary" />
              <h3 className="text-sm font-semibold">Ringkasan Akademik</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-bg p-4">
                <p className="text-xs text-text-secondary">Rata-rata Nilai</p>
                <p className="mt-1 text-2xl font-bold">
                  {numberLabel(summary.average_score)}
                </p>
                {summary.average_score !== null && (
                  <p
                    className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${summary.average_score >= 75 ? "text-success" : "text-warning"}`}
                  >
                    {summary.average_score >= 75 ? (
                      <CircleCheck size={14} />
                    ) : (
                      <TriangleAlert size={14} />
                    )}{" "}
                    {summary.average_score >= 75
                      ? "Di atas atau sama dengan acuan 75"
                      : "Di bawah acuan 75"}
                  </p>
                )}
              </div>
              <div className="rounded-lg bg-bg p-4">
                <p className="text-xs text-text-secondary">Nilai Tertinggi</p>
                <p className="mt-1 text-2xl font-bold text-success">
                  {numberLabel(summary.highest_score)}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {highestSubject || "Belum tersedia"}
                </p>
              </div>
              <div className="rounded-lg bg-bg p-4">
                <p className="text-xs text-text-secondary">Nilai Terendah</p>
                <p className="mt-1 text-2xl font-bold text-danger">
                  {numberLabel(summary.lowest_score)}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {lowestSubject || "Belum tersedia"}
                </p>
              </div>
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
              <ChartContainer
                title="Perkembangan Nilai"
                subtitle={
                  subject
                    ? "Perbandingan kode mapel yang sama"
                    : "Rata-rata nilai per semester; mapel dapat berbeda antarsemester"
                }
                controls={
                  <label className="block text-xs font-medium text-text-secondary">
                    Mata pelajaran
                    <select
                      className="field min-w-0"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    >
                      <option value="">Rata-rata semua mapel</option>
                      {subjectOptions.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                }
                height={240}
                isEmpty={!series.some((row) => row.avg !== null)}
              >
                <LineChart
                  data={series}
                  xKey="semester"
                  yKey="avg"
                  yLabel={subject ? "Nilai" : "Rata-rata Nilai"}
                  yDomain={[0, 100]}
                />
              </ChartContainer>
            <StudentAttendanceCard
              summary={data.attendance_summary}
              semesterLabel={period?.label}
            />
          </div>
          <ChartContainer
            title="Nilai per Mata Pelajaran"
            subtitle={period?.label}
            height={320}
            isEmpty={!scores.length}
          >
            <BarChart
              data={scores}
              xKey="subject"
              yKey="score"
              yLabel="Nilai"
              yDomain={[0, 100]}
              color={(row) =>
                row.score >= 75
                  ? "var(--color-primary-light)"
                  : "var(--color-danger)"
              }
            />
          </ChartContainer>
          {weakSubjects.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <AlertTriangle size={18} className="text-warning" />
                <h3 className="text-sm font-semibold">
                  Area yang Perlu Diperhatikan
                </h3>
              </div>
              <p className="mb-3 text-sm text-text-secondary">
                Mata pelajaran berikut memiliki nilai di bawah acuan 75.
                Pertimbangkan perhatian lebih atau bimbingan tambahan.
              </p>
              <div className="space-y-2">
                {weakSubjects.map((row) => (
                  <div
                    key={row.subject_id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-danger-light/30 p-3"
                  >
                    <span className="text-sm font-medium">{row.subject}</span>
                    <span className="text-sm font-bold text-danger">
                      {numberLabel(row.score)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
          <details className="rounded-xl border border-border bg-card p-5">
            <summary className="cursor-pointer py-2 text-sm font-semibold text-primary">
              Rincian nilai dan kehadiran
            </summary>
            <div className="mt-4 space-y-5">
              <ServerTable
                rows={data.subjects}
                columns={[
                  { key: "subject", label: "Mata pelajaran" },
                  { key: "score", label: "Nilai", render: numberLabel },
                ]}
              />
              <ServerTable
                rows={data.attendance}
                columns={[
                  { key: "month", label: "Bulan" },
                  { key: "total_days", label: "Hari efektif" },
                  { key: "hadir", label: "Hadir" },
                  { key: "izin", label: "Izin" },
                  { key: "sakit", label: "Sakit" },
                  { key: "alpa", label: "Alpa" },
                ]}
              />
            </div>
          </details>
        </>
      )}
    </div>
  );
}
export default function LiveParentDashboard() {
  const { user } = useAuth(),
    { filters } = useFilters();
  const result = useApi(
    filters.semester
      ? `/analytics/students/${user.student_id}?semester_id=${filters.semester}`
      : null,
  );
  return (
    <ApiState {...result} retry={result.reload}>
      {result.data && (
        <DashboardContent data={result.data} semester={filters.semester} />
      )}
    </ApiState>
  );
}
