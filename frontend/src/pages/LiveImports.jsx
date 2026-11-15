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
  Users,
  GraduationCap,
  CalendarCheck,
  BookOpen,
  School,
  Settings,
  ShieldCheck,
} from "lucide-react";
import useApi from "../hooks/useApi";
import { useFilters } from "../context/FilterContext";
import { api } from "../services/api";
import ApiState from "../components/ApiState";
import ServerTable from "../components/ServerTable";
import RecordPagination from "../components/RecordPagination";
import Administration from "./Administration";
import Accounts from "./Accounts";
import { getImportRowCount } from "../utils/importSummary";

const templates = [
  {
    id: "grades",
    label: "Data Nilai",
    description:
      "Impor nilai rapor final siswa per mata pelajaran dan semester.",
    icon: GraduationCap,
    tone: "bg-primary-50 text-primary",
  },
  {
    id: "attendance",
    label: "Data Kehadiran",
    description: "Impor rekapitulasi kehadiran siswa per bulan.",
    icon: CalendarCheck,
    tone: "bg-success-light text-success",
  },
  {
    id: "students",
    label: "Data Siswa",
    description: "Tambah atau perbarui identitas siswa berdasarkan NIS.",
    icon: Users,
    tone: "bg-gold-100 text-amber-800",
  },
  {
    id: "enrollments",
    label: "Penempatan Kelas",
    description: "Tempatkan siswa di kelas pada semester yang dipilih.",
    icon: School,
    tone: "bg-primary-50 text-primary",
  },
  {
    id: "subjects",
    label: "Mata Pelajaran",
    description: "Kelola kode, nama, dan kategori mata pelajaran.",
    icon: BookOpen,
    tone: "bg-primary-50 text-primary",
  },
  {
    id: "class-subjects",
    label: "Mapel Kelas",
    description: "Tentukan mata pelajaran yang tersedia di setiap kelas.",
    icon: Table2,
    tone: "bg-primary-50 text-primary",
  },
];
const names = Object.fromEntries(templates.map((t) => [t.id, t.label]));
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
  return (
    <div className="flex flex-wrap gap-3">
      {[
        ["csv", "CSV"],
        ["xlsx", "Excel"],
      ].map(([format, label]) => (
        <a
          key={format}
          className="btn-secondary gap-2 text-xs"
          href={`/api/v1/imports/templates/${kind}?format=${format}`}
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
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [commitKey, setCommitKey] = useState("");
  const input = useRef(null),
    pending = useRef(false);
  const definitions = useApi("/imports/templates"),
    result = useApi(batch ? `/imports/${batch}?page=${page}&limit=10` : null),
    history = useApi(`/imports?page=${historyPage}&limit=10`);
  const columns =
    definitions.data?.data.find((t) => t.id === kind)?.columns || [];
  const selected = templates.find((t) => t.id === kind),
    stage = result.data?.batch;
  const currentStep = step === 2 && stage?.status === "committed" ? 3 : step;
  function reset() {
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
      await api(`/imports/${batch}/commit`, {
        method: "POST",
        headers: { "Idempotency-Key": commitKey },
      });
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
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold">
              Pilih Jenis Data yang Akan Diimpor
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Pilih jenis data, lalu unduh template CSV atau Excel untuk mengisi
              datanya.
            </p>
          </div>
          <div
            aria-label="Jenis data yang diimpor"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {templates.map((t) => (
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
                      <table className="data-table">
                        <thead>
                          <tr>
                            {columns.map((c) => (
                              <th key={c}>{c}</th>
                            ))}
                          </tr>
                        </thead>
                      </table>
                    </div>
                    <p className="flex items-start gap-2 border-t border-border-light bg-primary-50/50 px-5 py-3 text-[11px] text-text-secondary">
                      <Info size={14} className="shrink-0" />
                      Gunakan nama dan urutan kolom pada template. Excel memakai
                      sheet Data; referensi kode tersedia pada sheet Referensi.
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
        <div className="space-y-4">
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
            accept=".csv,.xlsx"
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
              CSV atau XLSX · Maks. 5 MB dan 10.000 baris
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
                <div className="rounded-xl border border-border bg-card px-5 py-10 text-center">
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
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {["new", "updated", "unchanged", "error"].map((key) => (
                  <div
                    key={key}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <dt className="text-xs text-text-secondary">
                      {statusLabels[key]}
                    </dt>
                    <dd
                      className={`mt-1 text-xl font-semibold ${key === "error" && stage.result?.error ? "text-danger" : "text-primary"}`}
                    >
                      {stage.result?.[key] || 0}
                    </dd>
                  </div>
                ))}
              </dl>
              {currentStep === 2 && (
                <>
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <h3 className="border-b border-border-light px-5 py-4 text-xs font-semibold">
                      Pratinjau data ({getImportRowCount(stage.result)} baris)
                    </h3>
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
                            {columns.map((c) => (
                              <th key={c}>{c}</th>
                            ))}
                            <th>Perubahan</th>
                            <th>Kesalahan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.data.data.map((row) => (
                            <tr key={row.row_number}>
                              <td>{row.row_number}</td>
                              {columns.map((c) => (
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
                        total={getImportRowCount(stage.result)}
                        limit={10}
                        onPage={setPage}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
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
                    <button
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
                    </button>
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
                ]}
                page={historyPage}
                total={history.data.total}
                limit={10}
                onPage={setHistoryPage}
                onSelect={
                  busy
                    ? undefined
                    : (r) => {
                        setBatch(r.id);
                        setKind(r.kind);
                        setFile(null);
                        setPage(1);
                        setCommitKey(crypto.randomUUID());
                        setError("");
                        setStep(2);
                      }
                }
              />
            </div>
          )}
        </ApiState>
      </section>
    </section>
  );
}
export default function LiveImports() {
  const [tab, setTab] = useState("import");
  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-primary">
          {tab === "import"
            ? "Impor data"
            : tab === "master"
              ? "Data master"
              : "Akun dan keamanan"}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-text-secondary">
          {tab === "import"
            ? "Unggah file Excel atau CSV berisi nilai rapor, kehadiran, atau data siswa. Periksa pratinjau sebelum menyimpan seluruh data."
            : tab === "master"
              ? "Kelola tahun ajaran, semester, kelas, mata pelajaran, dan identitas siswa."
              : "Kelola akses akun dan keamanan aplikasi."}
        </p>
      </header>
      <nav
        aria-label="Pengelolaan data"
        className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
      >
        {[
          ["import", "Impor CSV/Excel", FileSpreadsheet],
          ["master", "Data master", Settings],
          ["accounts", "Akun dan keamanan", ShieldCheck],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${tab === id ? "bg-primary text-white" : "text-text-secondary hover:bg-primary-50"}`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
      <div hidden={tab !== "import"}>
        <ImportPanel />
      </div>
      {tab === "master" && <Administration />}
      {tab === "accounts" && <Accounts />}
    </div>
  );
}
