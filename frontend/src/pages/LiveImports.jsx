import BulkDocuments from "./BulkDocuments";
import PeriodPicker from "../components/PeriodPicker";
import { useRef, useState } from "react";
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  Eye,
  Trash2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  FileUp,
  Table2,
  Info,
  Clock,
  GraduationCap,
  BookOpen,
} from "lucide-react";
import useApi from "../hooks/useApi";
import { useFilters } from "../context/FilterContext";
import { api } from "../services/api";
import ApiState from "../components/ApiState";
import ServerTable from "../components/ServerTable";
import RecordPagination from "../components/RecordPagination";
import DeleteConfirmationDialog from "../components/DeleteConfirmationDialog";
import { getImportRowCount } from "../utils/importSummary";

const documentChoices = [
  {
    id: "tka",
    label: "Hasil TKA",
    description: "Unggah PDF hasil TKA berdasarkan NIS siswa.",
    icon: FileUp,
    tone: "bg-primary-50 text-primary",
  },
  {
    id: "diploma",
    label: "E-Ijazah",
    description: "Unggah PDF ijazah berdasarkan NIS siswa.",
    icon: GraduationCap,
    tone: "bg-primary-50 text-primary",
  },
];
const templates = [
  {
    id: "academic",
    label: "Akademik per Semester",
    description:
      "Siswa dan kelas, nilai rapor, serta rekap kehadiran dalam satu Excel.",
    icon: BookOpen,
    tone: "bg-primary-50 text-primary",
  },
  {
    id: "alumni",
    label: "Alumni",
    description: "Catat kelulusan siswa dan tambahkan alumni arsip.",
    icon: GraduationCap,
    tone: "bg-primary-50 text-primary",
  },
];
const names = {
  ...Object.fromEntries(templates.map((t) => [t.id, t.label])),
  grades: "Data Nilai",
  attendance: "Data Kehadiran",
  students: "Data Siswa",
  enrollments: "Penempatan Kelas",
  subjects: "Mata Pelajaran",
  "class-subjects": "Mapel Kelas",
};
const statusLabels = {
  processing: "Diproses",
  ready: "Siap disimpan",
  invalid: "Perlu diperbaiki",
  committed: "Tersimpan",
  failed: "Gagal",
  new: "Baru",
  updated: "Berubah",
  unchanged: "Tetap",
  error: "Kesalahan",
};
const steps = [
  "Pilih Jenis Data",
  "Unggah File",
  "Pratinjau & Validasi",
  "Selesai",
];
function TemplateDownloads({ kind }) {
  const { filters, semesters } = useFilters();
  if (
    kind === "academic" &&
    !semesters.some((s) => s.id === filters.semester && !s.locked)
  )
    return (
      <p role="status" className="text-sm text-text-secondary">
        Pilih semester terbuka untuk mengunduh template akademik.
      </p>
    );
  return (
    <div className="flex flex-wrap gap-3">
      {[
        ["csv", "CSV"],
        ["xlsx", "Excel"],
      ]
        .filter(([format]) => kind !== "academic" || format === "xlsx")
        .map(([format, label]) => (
          <a
            key={format}
            className="btn-secondary gap-2 text-xs"
            href={`/api/v1/imports/templates/${kind}?format=${format}&semester_id=${filters.semester || ""}`}
          >
            <Download size={14} />
            Unduh template {label}
          </a>
        ))}
    </div>
  );
}
function ImportPanel() {
  const { refresh } = useFilters();
  const [step, setStep] = useState(0),
    [kind, setKind] = useState(null),
    [file, setFile] = useState(null),
    [dragging, setDragging] = useState(false),
    [batch, setBatch] = useState(null),
    [page, setPage] = useState(1),
    [historyPage, setHistoryPage] = useState(1),
    [deletingHistory, setDeletingHistory] = useState(null),
    [historyNotice, setHistoryNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [accountFile, setAccountFile] = useState(null),
    [commitKey, setCommitKey] = useState("");
  const input = useRef(null),
    pending = useRef(false);
  const [view, setView] = useState({ change: "auto", sheet: "", nis: "" });
  const query = new URLSearchParams({ ...view, page, limit: 10 });
  function filter(next) {
    setView((previous) => ({ ...previous, ...next }));
    setPage(1);
  }
  const definitions = useApi("/imports/templates"),
    result = useApi(batch ? `/imports/${batch}?${query}` : null),
    history = useApi(`/imports?page=${historyPage}&limit=10`);
  const definition = definitions.data?.data.find((t) => t.id === kind);
  const columns = definition?.columns || result.data?.columns || [];
  const selected = templates.find((t) => t.id === kind),
    stage = result.data?.batch;
  const currentStep = step === 2 && stage?.status === "committed" ? 3 : step;
  function reset() {
    setAccountFile(null);
    setStep(0);
    setKind(null);
    setFile(null);
    setBatch(null);
    setPage(1);
    setError("");
    setCommitKey("");
  }
  function chooseFile(next) {
    if (pending.current || !next) return;
    setError("");
    if (kind === "academic" && !/\.xlsx$/i.test(next.name)) {
      setFile(null);
      setError("Gunakan template akademik XLSX.");
      return;
    }
    if (!/\.(csv|xlsx)$/i.test(next.name)) {
      setFile(null);
      setError("Gunakan berkas CSV atau XLSX.");
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      setFile(null);
      setError("Ukuran berkas maksimal 5 MB.");
      return;
    }
    setFile(next);
  }
  async function upload() {
    if (!file || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await api(`/imports/${kind}`, { method: "POST", body });
      setBatch(data.id);
      setView({ change: "auto", sheet: "", nis: "" });
      setPage(1);
      setCommitKey(crypto.randomUUID());
      setStep(2);
      history.reload();
    } catch (e) {
      setError(e.message);
      history.reload();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function commit() {
    if (pending.current || stage?.status !== "ready") return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const saved = await api(`/imports/${batch}/commit`, {
        method: "POST",
        headers: { "Idempotency-Key": commitKey },
      });
      setAccountFile(saved.accounts_xlsx || null);
      setStep(3);
      result.reload();
      history.reload();
      refresh();
    } catch (e) {
      setError(e.message);
      result.reload();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function openHistory(row) {
    setAccountFile(null);
    setBatch(row.id);
    setView({ change: "auto", sheet: "", nis: "" });
    setKind(row.kind);
    setFile(null);
    setPage(1);
    setCommitKey(crypto.randomUUID());
    setError("");
    setStep(2);
  }
  async function removeHistory() {
    const { message } = await api(`/imports/${deletingHistory.id}`, { method: "DELETE" });
    if (batch === deletingHistory.id) reset();
    setDeletingHistory(null);
    setHistoryNotice(message);
    if (historyPage > 1 && history.data?.data.length === 1)
      setHistoryPage((previous) => previous - 1);
    history.reload();
  }
  if (documentChoices.some((choice) => choice.id === kind))
    return <BulkDocuments type={kind} onBack={reset} />;
  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5">
        <ol aria-label="Langkah impor" className="grid grid-cols-4 gap-3">
          {steps.map((label, i) => (
            <li
              key={label}
              className="min-w-0"
              aria-current={i === currentStep ? "step" : undefined}
            >
              <div
                className={`mb-2 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i < currentStep ? "bg-success text-white" : i === currentStep ? "bg-primary text-white" : "bg-border-light text-text-muted"}`}
              >
                {i < currentStep ? <CheckCircle2 size={16} /> : i + 1}
              </div>
              <span
                className={`break-words text-[10px] font-medium sm:text-xs ${i === currentStep ? "text-primary" : "text-text-muted"}`}
              >
                {label}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {error && (
        <p
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-light p-4 text-xs text-danger"
        >
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </p>
      )}
      {currentStep === 0 && (
        <div className="motion-panel space-y-4">
          <div>
            <h2 className="text-sm font-semibold">
              Pilih Jenis Data yang Akan Diimpor
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Pilih data akademik atau alumni untuk mengunduh template, atau
              pilih jenis dokumen untuk mengunggah PDF.
            </p>
          </div>
          <div
            aria-label="Jenis data yang diimpor"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {templates.concat(documentChoices)
              .map((t) => (
                <button
                  type="button"
                  key={t.id}
                  aria-pressed={kind === t.id}
                  onClick={() => {
                    setKind(t.id);
                    setError("");
                  }}
                  className={`relative rounded-xl border-2 p-5 text-left transition-colors ${kind === t.id ? "border-primary bg-primary-50 shadow-md shadow-primary/10" : "border-border-light bg-card hover:border-primary/30"}`}
                >
                  {kind === t.id && (
                    <CheckCircle2
                      size={20}
                      className="absolute right-3 top-3 text-primary"
                    />
                  )}
                  <span
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${t.tone}`}
                  >
                    <t.icon size={22} />
                  </span>
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-text-secondary">
                    {t.description}
                  </span>
                </button>
              ))}
          </div>
          {kind && (
            <>
              {kind === "academic" && <PeriodPicker />}
              <TemplateDownloads kind={kind} />
              <ApiState {...definitions} retry={definitions.reload}>
                {definitions.data && (
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <h3 className="flex items-center gap-2 border-b border-border-light px-5 py-4 text-xs font-semibold">
                      <Table2 size={16} className="text-primary" />
                      Format kolom {selected.label}
                    </h3>
                    <div
                      className="overflow-x-auto"
                      tabIndex={0}
                      role="region"
                      aria-label="Kolom template"
                    >
                      {definition?.sheets ? (
                        <dl className="space-y-2 p-4 text-sm">
                          {Object.entries(definition.sheets).map(
                            ([sheet, fields]) => (
                              <div key={sheet}>
                                <dt className="font-semibold">{sheet}</dt>
                                <dd>{fields.join(", ")}</dd>
                              </div>
                            ),
                          )}
                        </dl>
                      ) : (
                        <table className="data-table">
                          <thead>
                            <tr>
                              {columns.map((c) => (
                                <th key={c}>{c}</th>
                              ))}
                            </tr>
                          </thead>
                        </table>
                      )}
                    </div>
                    <p className="flex items-start gap-2 border-t border-border-light bg-primary-50/50 px-5 py-3 text-[11px] text-text-secondary">
                      <Info size={14} className="shrink-0" />
                      {kind === "academic"
                        ? "Isi sheet Siswa dan Kelas, Nilai Rapor, atau Kehadiran Semester. Periode tersimpan di Petunjuk."
                        : "Gunakan nama dan urutan kolom pada sheet Data."}
                    </p>
                  </div>
                )}
              </ApiState>
            </>
          )}
          <div className="flex justify-end">
            <button
              className="btn-primary gap-2 text-xs"
              disabled={!kind || !columns.length}
              onClick={() => setStep(1)}
            >
              Lanjut unggah <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
      {currentStep === 1 && (
        <div className="motion-panel space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              className="btn-secondary gap-2 text-xs"
              disabled={busy}
              onClick={() => setStep(0)}
            >
              <ArrowLeft size={14} />
              Kembali
            </button>
            <h2 className="text-sm font-semibold">Unggah {selected?.label}</h2>
          </div>
          <input
            ref={input}
            type="file"
            accept={kind === "academic" ? ".xlsx" : ".csv,.xlsx"}
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              chooseFile(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            aria-label="Unggah file data CSV atau Excel"
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              chooseFile(e.dataTransfer.files[0]);
            }}
            className={`w-full rounded-xl border-2 border-dashed p-8 text-center transition-colors sm:p-12 ${dragging ? "border-primary bg-primary-50" : "border-border hover:border-primary hover:bg-primary-50/30"}`}
          >
            <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary-50 text-primary">
              {busy ? (
                <RefreshCw size={28} className="animate-spin" />
              ) : (
                <FileUp size={28} />
              )}
            </span>
            <span className="block text-sm font-semibold">
              {busy
                ? "Sedang memvalidasi berkas…"
                : dragging
                  ? "Lepas file di sini"
                  : "Seret & lepas file di sini"}
            </span>
            <span className="mt-1.5 block text-xs text-text-secondary">
              atau klik untuk memilih file
            </span>
            <span className="mt-4 block text-[11px] text-text-secondary">
              {kind === "academic" ? "XLSX" : "CSV atau XLSX"} · Maks. 5 MB dan
              10.000 baris
            </span>
          </button>
          {file && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <FileSpreadsheet size={24} className="shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="break-all text-xs font-semibold">{file.name}</p>
                <p className="mt-1 text-[11px] text-text-secondary">
                  {(file.size / 1024).toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}{" "}
                  KB
                </p>
              </div>
              <button
                className="btn-secondary"
                aria-label="Hapus file pilihan"
                disabled={busy}
                onClick={() => setFile(null)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
          <TemplateDownloads kind={kind} />
          <p className="text-xs text-text-secondary">
            Data belum disimpan sebelum Anda memeriksa pratinjau dan
            mengonfirmasi impor.
          </p>
          <div className="flex justify-end">
            <button
              className="btn-primary gap-2 text-xs"
              disabled={!file || busy}
              onClick={upload}
            >
              <Eye size={15} />
              {busy ? "Memvalidasi…" : "Unggah dan validasi"}
            </button>
          </div>
        </div>
      )}
      {(currentStep === 2 || currentStep === 3) && (
        <ApiState {...result} retry={result.reload}>
          {stage && (
            <div className="space-y-4">
              {currentStep === 3 ? (
                <div className="motion-panel rounded-xl border border-border bg-card px-5 py-10 text-center">
                  <CheckCircle2
                    size={44}
                    className="mx-auto mb-4 text-success"
                  />
                  <h2 className="text-lg font-semibold">Impor berhasil</h2>
                  <p className="mt-2 text-sm text-text-secondary">
                    {getImportRowCount(stage.result)} baris {names[stage.kind]}{" "}
                    telah diproses dan tersimpan di server.
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Dashboard akan membaca data terbaru.
                  </p>
                  {stage.result?.accounts_created > 0 && (
                    <div className="mt-4 space-y-2">
                      <p>
                        {stage.result.accounts_created} akun siswa baru aktif.
                      </p>
                      {accountFile && (
                        <>
                          <p className="text-sm text-text-secondary">
                            Unduh sebelum meninggalkan halaman ini. Bagikan
                            hanya data milik masing-masing siswa.
                          </p>
                          <button
                            className="btn-secondary"
                            onClick={() => {
                              const bytes = Uint8Array.from(
                                atob(accountFile),
                                (c) => c.charCodeAt(0),
                              );
                              const url = URL.createObjectURL(
                                new Blob([bytes], {
                                  type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                }),
                              );
                              const link = document.createElement("a");
                              link.href = url;
                              link.download = "Akun_Siswa_Baru.xlsx";
                              link.click();
                              setAccountFile(null);
                              setTimeout(() => URL.revokeObjectURL(url), 10000);
                            }}
                          >
                            Unduh daftar akun baru
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  <button
                    className="btn-primary mt-6 gap-2 text-xs"
                    onClick={reset}
                  >
                    <Upload size={15} />
                    Impor data lagi
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                      <Eye size={16} className="text-primary" />
                      Pratinjau {names[stage.kind]}
                    </h2>
                    {selected && stage.status !== "invalid" && (
                      <button
                        className="btn-secondary gap-2 text-xs"
                        disabled={busy}
                        onClick={() => {
                          setStep(1);
                          setError("");
                        }}
                      >
                        <ArrowLeft size={14} />
                        Ganti berkas
                      </button>
                    )}
                  </div>
                  <p
                    role="status"
                    className={`rounded-xl border p-4 text-xs ${stage.status === "ready" ? "border-success/20 bg-success-light text-success" : "border-warning/20 bg-warning-light text-text-primary"}`}
                  >
                    {stage.status === "ready"
                      ? "Semua baris valid. Periksa perubahan sebelum mengonfirmasi."
                      : stage.status === "invalid"
                        ? "Ada kesalahan. Perbaiki berkas dan unggah ulang; belum ada data yang disimpan."
                        : `Status: ${statusLabels[stage.status] || stage.status}. Unggah ulang bila proses tidak dapat dilanjutkan.`}
                  </p>
                </>
              )}
              {currentStep === 2 && stage.kind === "academic" && (
                <p className="text-sm font-medium text-primary">
                  {stage.result?.period} · {result.data.summary.students} NIS unik · {result.data.summary.grades} nilai rapor · {result.data.summary.attendance} rekap kehadiran
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {["new", "updated", "unchanged", "error"].map((key) => (
                  <button
                    key={key}
                    disabled={currentStep !== 2}
                    aria-pressed={result.data.status === key}
                    onClick={() => filter({ change: result.data.status === key ? "" : key })}
                    className="rounded-xl border border-border bg-card p-4 text-left aria-pressed:border-primary aria-pressed:bg-primary-50"
                  >
                    <span className="block text-xs text-text-secondary">
                      {statusLabels[key]}
                    </span>
                    <span
                      className={`mt-1 block text-xl font-semibold ${key === "error" && stage.result?.error ? "text-danger" : "text-primary"}`}
                    >
                      {stage.result?.[key] || 0}
                    </span>
                  </button>
                ))}
              </div>
              {currentStep === 2 && (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="space-y-3 border-b border-border-light px-5 py-4">
                      {stage.kind === "academic" && (
                        <div role="group" aria-label="Lembar Excel" className="flex flex-wrap gap-2">
                          {[["", "Semua lembar", getImportRowCount(stage.result)], ["Siswa dan Kelas", "Siswa dan Kelas", result.data.summary.roster], ["Nilai Rapor", "Nilai Rapor", result.data.summary.grades], ["Kehadiran Semester", "Kehadiran Semester", result.data.summary.attendance]].map(([sheet, label, count]) =>
                            <button key={sheet} aria-pressed={view.sheet === sheet} className="btn-secondary aria-pressed:bg-primary aria-pressed:text-white" onClick={() => filter({ sheet })}>{label} ({count})</button>
                          )}
                        </div>
                      )}
                      {columns.includes("nis") && <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
                        event.preventDefault();
                        filter({ nis: new FormData(event.currentTarget).get("nis").trim() });
                      }}>
                        <label className="text-sm">Cari NIS<input className="field" type="search" name="nis" maxLength={100} defaultValue={view.nis} /></label>
                        <button className="btn-secondary">Cari</button>
                      </form>}
                      <p className="text-sm">{result.data.summary.total} baris cocok · {statusLabels[result.data.status] || "Semua status"}</p>
                      {(view.nis || view.sheet || result.data.status) && <button className="btn-secondary" onClick={() => filter({ sheet: "", nis: "", change: "" })}>Hapus filter</button>}
                    </div>
                    <details className="px-5 py-3 text-xs">
                      <summary className="cursor-pointer font-semibold">
                      Pratinjau data ({getImportRowCount(stage.result)} baris){" "}
                      {stage.result?.period}
                      </summary>
                      {stage.result?.subjectCounts &&
                        Object.keys(stage.result.subjectCounts).length > 0 && (
                          <details className="mt-2">
                            <summary>Jumlah mapel dalam file per NIS</summary>
                            <ul className="max-h-48 overflow-auto">
                              {Object.entries(stage.result.subjectCounts).map(
                                ([nis, n]) => (
                                  <li key={nis}>
                                    {nis} · {n} mapel
                                  </li>
                                ),
                              )}
                            </ul>
                          </details>
                        )}
                    </details>
                    <div
                      className="overflow-x-auto"
                      tabIndex={0}
                      role="region"
                      aria-label="Tabel pratinjau impor"
                    >
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Baris</th>
                            {result.data.columns.map((c) => (
                              <th key={c}>{c}</th>
                            ))}
                            <th>Perubahan</th>
                            <th>Kesalahan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.data.data.map((row) => (
                            <tr key={row.row_number}>
                              <td>
                                {row.data.sheet
                                  ? row.data.sheet + " · " + row.data.baris
                                  : row.row_number}
                              </td>
                              {result.data.columns.map((c) => (
                                <td key={c}>
                                  {row.data[c] === null ||
                                  row.data[c] === "" ? (
                                    <span className="text-text-muted">
                                      kosong
                                    </span>
                                  ) : (
                                    String(row.data[c] ?? "")
                                  )}
                                </td>
                              ))}
                              <td>{statusLabels[row.change] || row.change}</td>
                              <td className="text-danger">
                                {row.errors.map((e) => e.message).join("; ")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="p-4">
                      <RecordPagination
                        page={page}
                        total={result.data.summary.total}
                        limit={10}
                        onPage={setPage}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {stage.status === "invalid" && selected && <button className="btn-primary" onClick={() => { setFile(null); setStep(1); setError(""); }}>Unggah berkas perbaikan</button>}
                    <button
                      className="btn-secondary text-xs"
                      disabled={busy}
                      onClick={reset}
                    >
                      Mulai impor lain
                    </button>
                    {stage.result?.error > 0 && (
                      <a
                        className="btn-secondary gap-2 text-xs"
                        href={`/api/v1/imports/${batch}/errors`}
                      >
                        <Download size={14} />
                        Unduh laporan kesalahan
                      </a>
                    )}
                    {stage.status === "ready" && <div className="flex flex-wrap items-center gap-3"><span className="text-sm">{stage.result.new} baris baru · {stage.result.updated} diperbarui</span><button
                      className="btn-primary gap-2 text-xs"
                      disabled={
                        busy ||
                        stage.status !== "ready" ||
                        new Date(stage.expires_at) <= new Date()
                      }
                      onClick={commit}
                    >
                      <Upload size={15} />
                      {busy ? "Menyimpan…" : "Konfirmasi simpan seluruh data"}
                    </button></div>}
                  </div>
                  <p className="text-xs text-text-secondary">
                    Pratinjau berlaku sampai{" "}
                    {new Date(stage.expires_at).toLocaleString("id-ID")}. Jika
                    data berubah atau pratinjau kedaluwarsa, unggah ulang berkas
                    untuk validasi terbaru.
                  </p>
                </>
              )}
            </div>
          )}
        </ApiState>
      )}
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Clock size={16} className="text-primary" />
          Riwayat impor saya
        </h2>
        {historyNotice && <p role="status" className="text-sm">{historyNotice}</p>}
        {deletingHistory && (
          <DeleteConfirmationDialog
            title="Hapus riwayat impor?"
            description={`Riwayat ${names[deletingHistory.kind] || deletingHistory.kind} beserta baris pratinjaunya akan dihapus secara permanen.`}
            confirmLabel="Hapus riwayat"
            onCancel={() => setDeletingHistory(null)}
            onDelete={removeHistory}
          />
        )}
        <ApiState {...history} retry={history.reload}>
          {history.data && (
            <div className="rounded-xl border border-border bg-card p-4">
              <ServerTable
                rows={history.data.data}
                columns={[
                  { key: "kind", label: "Jenis data", render: (v) => names[v] },
                  {
                    key: "status",
                    label: "Status",
                    render: (v) => statusLabels[v] || v,
                  },
                  {
                    key: "created_at",
                    label: "Waktu",
                    render: (v) => new Date(v).toLocaleString("id-ID"),
                  },
                  {
                    key: "actions",
                    label: "Tindakan",
                    render: (_value, row) => (
                      <div className="flex items-center gap-2">
                        <button type="button" className="btn-secondary" disabled={busy} onClick={() => openHistory(row)}>
                          Lihat
                        </button>
                        <button
                          type="button"
                          className="admin-action text-danger hover:bg-danger-light hover:text-danger"
                          title={row.status === "processing" ? "Impor masih diproses" : "Hapus riwayat"}
                          aria-label={`Hapus riwayat ${names[row.kind] || row.kind}, ${new Date(row.created_at).toLocaleString("id-ID")}`}
                          disabled={busy || row.status === "processing"}
                          onClick={() => {
                            setHistoryNotice("");
                            setDeletingHistory(row);
                          }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    ),
                  },
                ]}
                page={historyPage}
                total={history.data.total}
                limit={10}
                onPage={setHistoryPage}
              />
            </div>
          )}
        </ApiState>
      </section>
    </section>
  );
}
export default function LiveImports() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-primary">Impor Data</h1>
      <ImportPanel />
    </div>
  );
}
