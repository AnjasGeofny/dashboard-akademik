import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  School,
  AlertTriangle,
  ArrowLeft,
  Search,
} from "lucide-react";
import { useFilters } from "../context/FilterContext";
import useApi from "../hooks/useApi";
import StudentPageHeader from "../components/StudentPageHeader";
import PeriodPicker from "../components/PeriodPicker";
import ApiState from "../components/ApiState";
import KPICard from "../components/cards/KPICard";
import ClassDirectory from "../components/ClassDirectory";
import AcademicStudentTable from "../components/AcademicStudentTable";
import ChartContainer from "../components/charts/ChartContainer";
import ClassMonitoringChart from "../components/charts/ClassMonitoringChart";
import { classChartData } from "../utils/metrics";

export default function LiveOverview({ monitoring = false }) {
  const { filters } = useFilters();
  return (
    <OverviewContent
      key={`${monitoring}:${filters.semester}`}
      monitoring={monitoring}
    />
  );
}
function OverviewContent({ monitoring }) {
  const { filters, semesters } = useFilters();
  const [selectedClass, setClass] = useState(null),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("");
  const overview = useApi(
    filters.semester
      ? `/analytics/overview?semester_id=${filters.semester}`
      : null,
  );
  const summary = overview.data?.summary;
  const query = `semester_id=${filters.semester}&class_id=${selectedClass?.class_id || ""}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`;
  return (
    <div className="space-y-6">
      {monitoring ? (
        <StudentPageHeader monitoring><PeriodPicker /></StudentPageHeader>
      ) : (
      <section
        aria-label="Ringkasan dan periode laporan"
        className="flex flex-col gap-5 border-b border-border pb-6 xl:flex-row xl:items-end xl:justify-between"
      >
        <div>
          <h1
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary"
          >
            Ringkasan akademik
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-text-secondary">
            Jumlah siswa per kelas dan status monitoring per semester.
          </p>
        </div>
        <div className="min-w-0 xl:w-88 xl:shrink-0">
          <PeriodPicker />
        </div>
      </section>
      )}
      {filters.semester && (
        <ApiState {...overview} retry={overview.reload}>
          {summary &&
            (monitoring ? (
              <>
                {!selectedClass ? (
                  <ClassDirectory
                    key={filters.semester}
                    classes={overview.data.classes}
                    onSelect={setClass}
                  />
                ) : (
                  <>
                    <div className="motion-panel bg-card rounded-xl border border-border p-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-primary">
                          Kelas {selectedClass.label}
                        </p>
                        <button
                          className="btn-secondary gap-2"
                          onClick={() => {
                            setClass(null);
                            setSearch("");
                            setStatus("");
                          }}
                        >
                          <ArrowLeft size={15} /> Ganti kelas
                        </button>
                      </div>
                      <div className="flex flex-wrap items-end gap-3">
                        <label className="flex-1 min-w-0 text-xs font-medium text-text-secondary">
                          Cari Siswa
                          <div className="relative mt-1">
                            <Search
                              size={16}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                            />
                            <input
                              type="search"
                              className="field pl-9"
                              placeholder="Cari nama atau NIS siswa..."
                              value={search}
                              onChange={(e) => setSearch(e.target.value)}
                            />
                          </div>
                        </label>
                        <label className="text-xs font-medium text-text-secondary">
                          Status
                          <select
                            className="field"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                          >
                            <option value="">Semua Status</option>
                            {["Baik", "Perlu Dipantau", "Perlu Perhatian"].map(
                              (s) => (
                                <option key={s}>{s}</option>
                              ),
                            )}
                            <option value="incomplete">
                              Data belum lengkap
                            </option>
                          </select>
                        </label>
                      </div>
                    </div>
                    <AcademicStudentTable
                      key={query}
                      query={query}
                    emptyMessage={selectedClass.total === 0
                      ? "Belum ada siswa di kelas ini pada semester yang dipilih."
                      : "Tidak ada siswa yang cocok dengan filter."}
                    />
                  </>
                )}
              </>
            ) : (
              <>
                <div className="report-metrics grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <KPICard
                    inline
                    title="Total Siswa"
                    value={summary.total_students}
                    icon={Users}
                    subtitle="Siswa terdaftar pada semester ini"
                  />
                  <KPICard
                    inline
                    title="Total Kelas"
                    value={overview.data.classes.length}
                    icon={School}
                    subtitle="Kelas terdaftar pada tahun ajaran ini"
                  />
                  <KPICard
                    inline
                    title="Perlu Perhatian"
                    value={summary.perhatian}
                    icon={AlertTriangle}
                    color="danger"
                    subtitle={`${summary.total_students} siswa dipantau`}
                  />
                </div>
                <ChartContainer
                  title="Jumlah Siswa per Kelas"
                  subtitle={`Kelas pada semester ${semesters.find((s) => s.id === filters.semester)?.label || ""}`}
                  height={340}
                  isEmpty={!overview.data.classes.length}
                >
                  <ClassMonitoringChart
                    data={classChartData(overview.data.classes)}
                  />
                </ChartContainer>
                <section>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="text-sm font-semibold text-text-primary">
                        Siswa yang Memerlukan Perhatian
                      </h2>
                      <p className="mt-1 text-xs text-text-secondary">
                        Pilih siswa untuk melihat detail nilai dan kehadirannya.
                      </p>
                    </div>
                    <Link
                      to="/students"
                      className="inline-flex min-h-11 items-center rounded-md px-3 py-2 text-xs font-medium text-primary underline underline-offset-4 hover:bg-primary-50"
                    >
                      Lihat semua siswa
                    </Link>
                  </div>
                  <AcademicStudentTable
                    query={`semester_id=${filters.semester}&status=attention`}
                    emptyMessage="Tidak ada siswa yang memerlukan perhatian saat ini"
                  />
                </section>
              </>
            ))}
        </ApiState>
      )}
    </div>
  );
}
