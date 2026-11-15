import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Award, CalendarCheck, AlertTriangle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFilters } from "../context/FilterContext";
import useApi from "../hooks/useApi";
import ApiState from "../components/ApiState";
import KPICard from "../components/cards/KPICard";
import StudentAvatar from "../components/cards/StudentAvatar";
import StudentAttendanceCard from "../components/cards/StudentAttendanceCard";
import StudentSemesterFilter from "../components/filters/StudentSemesterFilter";
import StudentSemesterHistory from "../components/tables/StudentSemesterHistory";
import StatusBadge from "../components/tables/StatusBadge";
import ServerTable from "../components/ServerTable";
import ChartContainer from "../components/charts/ChartContainer";
import LineChart from "../components/charts/LineChart";
import BarChart from "../components/charts/BarChart";
import { numberLabel, trendChartData } from "../utils/metrics";
import { getStudentDashboardView } from "../utils/studentDashboard";

function StudentContent({ data, semester }) {
  const [subject, setSubject] = useState("");
  const { history, scores, subjectOptions } = getStudentDashboardView(data);
  const summary = data.summary;
  const period = history.find((row) => row.semesterId === semester);
  const status = summary?.status;
  const hasData =
    summary && (summary.subjects_recorded > 0 || summary.months_recorded > 0);
  const series = subject
    ? data.subject_series
        .filter((row) => row.code === subject)
        .map((row) => ({ semester: row.label, avg: row.score }))
    : trendChartData(data.series);
  return (
    <>
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <StudentAvatar student={data.student} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-xl font-bold text-text-primary">
              {data.student.name}
            </h1>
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
              title="Status"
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
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartContainer
              title="Perkembangan Nilai"
              subtitle={
                subject
                  ? "Perbandingan kode mapel yang sama"
                  : "Rata-rata nilai per semester"
              }
              height={300}
              isEmpty={!series.some((row) => row.avg !== null)}
            >
              <LineChart
                data={series}
                xKey="semester"
                yKey="avg"
                yLabel="Rata-rata Nilai"
                yDomain={[0, 100]}
              />
            </ChartContainer>
            <StudentAttendanceCard
              summary={data.attendance_summary}
              semesterLabel={period?.label}
            />
          </div>
          <label className="block max-w-sm text-xs font-medium text-text-secondary">
            Tren nilai
            <select
              className="field"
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
          <details className="rounded-xl border border-border bg-card p-5">
            <summary className="cursor-pointer py-2 text-sm font-semibold text-primary">
              Rincian nilai dan kehadiran
            </summary>
            <div className="mt-4 space-y-5">
              <ServerTable
                rows={data.subjects}
                columns={[
                  { key: "code", label: "Kode" },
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
      <StudentSemesterHistory history={history} semesterId={semester} />
    </>
  );
}
export default function LiveStudent() {
  const { studentId } = useParams(),
    { user } = useAuth(),
    { filters } = useFilters();
  const id = user.role === "student" ? user.student_id : studentId;
  const result = useApi(
    filters.semester
      ? `/analytics/students/${id}?semester_id=${filters.semester}`
      : null,
  );
  return (
    <div className="space-y-6">
      <Link
        to="/students"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-text-secondary transition-colors hover:bg-primary-50 hover:text-primary"
      >
        <ArrowLeft size={16} />
        Kembali ke monitoring
      </Link>
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <StudentContent
            key={id}
            data={result.data}
            semester={filters.semester}
          />
        )}
      </ApiState>
    </div>
  );
}
