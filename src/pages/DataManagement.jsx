import { useState, useRef, useCallback, useMemo } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  X,
  Download,
  Eye,
  Trash2,
  ArrowRight,
  RefreshCw,
  Database,
  FileUp,
  Table2,
  ChevronDown,
  Info,
  Clock,
  FileText,
  Users,
  GraduationCap,
  CalendarCheck,
} from 'lucide-react';
import Papa from 'papaparse';

/* ── Template definitions ──────────────────────────────────────────────── */
const dataTemplates = [
  {
    id: 'grades',
    label: 'Data Nilai',
    icon: GraduationCap,
    description: 'Import nilai ujian harian, UTS, dan UAS siswa',
    color: '#003572',
    bgColor: '#e8f1fc',
    columns: ['NIS', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Semester', 'Nilai'],
    sampleData: [
      ['20240001', 'Ahmad Rizki Pratama', 'X-1', 'Matematika', 'Ganjil 2024/2025', '85'],
      ['20240002', 'Siti Nurhaliza', 'X-1', 'Matematika', 'Ganjil 2024/2025', '92'],
      ['20240003', 'Muhammad Faisal', 'X-1', 'Matematika', 'Ganjil 2024/2025', '78'],
    ],
  },
  {
    id: 'attendance',
    label: 'Data Kehadiran',
    icon: CalendarCheck,
    description: 'Import rekapitulasi kehadiran siswa per bulan',
    color: '#059669',
    bgColor: '#d1fae5',
    columns: ['NIS', 'Nama Siswa', 'Kelas', 'Bulan', 'Semester', 'Hadir', 'Izin', 'Sakit', 'Alpha'],
    sampleData: [
      ['20240001', 'Ahmad Rizki Pratama', 'X-1', 'Jul 2024', 'Ganjil 2024/2025', '20', '1', '1', '0'],
      ['20240002', 'Siti Nurhaliza', 'X-1', 'Jul 2024', 'Ganjil 2024/2025', '22', '0', '0', '0'],
      ['20240003', 'Muhammad Faisal', 'X-1', 'Jul 2024', 'Ganjil 2024/2025', '16', '2', '2', '2'],
    ],
  },
  {
    id: 'students',
    label: 'Data Siswa',
    icon: Users,
    description: 'Import data master siswa baru atau update',
    color: '#f5b731',
    bgColor: '#fef3c7',
    columns: ['NIS', 'Nama Lengkap', 'Kelas', 'Jenis Kelamin', 'Nama Orang Tua'],
    sampleData: [
      ['20240001', 'Ahmad Rizki Pratama', 'X-1', 'L', 'Bapak Pratama'],
      ['20240002', 'Siti Nurhaliza', 'X-1', 'P', 'Ibu Nurhaliza'],
      ['20240003', 'Muhammad Faisal', 'X-1', 'L', 'Bapak Faisal'],
    ],
  },
];

/* ── Helpers ────────────────────────────────────────────────────────── */
function generateCSV(template) {
  const rows = [template.columns.join(','), ...template.sampleData.map((r) => r.join(','))];
  return rows.join('\n');
}

function downloadTemplate(template) {
  const csv = generateCSV(template);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `template_${template.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function parseExcel(file) {
  return import('exceljs').then(({ default: ExcelJS }) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const wb = new ExcelJS.Workbook();
          await wb.xlsx.load(e.target.result);
          const ws = wb.worksheets[0];
          if (!ws) return reject(new Error('File Excel kosong'));
          const rows = [];
          ws.eachRow((row, rowNumber) => {
            const values = [];
            row.eachCell({ includeEmpty: true }, (cell) => {
              values.push(cell.text || '');
            });
            rows.push(values);
          });
          const headers = rows[0] || [];
          const data = rows.slice(1).map((r) => {
            const obj = {};
            headers.forEach((h, i) => {
              obj[h] = r[i] || '';
            });
            return obj;
          });
          resolve({ headers, data, totalRows: data.length });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsArrayBuffer(file);
    });
  });
}

function parseCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        resolve({
          headers: results.meta.fields || [],
          data: results.data,
          totalRows: results.data.length,
        });
      },
      error(err) {
        reject(err);
      },
    });
  });
}

/* ── Steps ──────────────────────────────────────────────────────────── */
const STEPS = ['Pilih Jenis Data', 'Upload File', 'Preview & Validasi', 'Selesai'];

/* ══════════════════════════════════════════════════════════════════════
   Main Component
   ══════════════════════════════════════════════════════════════════════ */
export default function DataManagement() {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importHistory, setImportHistory] = useState([]);
  const [previewPage, setPreviewPage] = useState(0);
  const [validationErrors, setValidationErrors] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const PREVIEW_PER_PAGE = 10;

  /* ── Validation ─────────────────────────────────────────────────── */
  const validateData = useCallback(
    (headers, data) => {
      if (!selectedTemplate) return [];
      const errors = [];
      const expectedCols = selectedTemplate.columns;

      // Check column matching
      const missingCols = expectedCols.filter(
        (c) => !headers.some((h) => h.toLowerCase().trim() === c.toLowerCase().trim())
      );
      if (missingCols.length > 0) {
        errors.push({
          type: 'warning',
          message: `Kolom tidak ditemukan: ${missingCols.join(', ')}. Pastikan header sesuai template.`,
        });
      }

      // Check empty rows
      const emptyRows = data.filter((row) =>
        Object.values(row).every((v) => !v || String(v).trim() === '')
      );
      if (emptyRows.length > 0) {
        errors.push({
          type: 'warning',
          message: `${emptyRows.length} baris kosong akan diabaikan saat import.`,
        });
      }

      // Type-specific checks
      if (selectedTemplate.id === 'grades') {
        const invalidScores = data.filter((row) => {
          const val = parseFloat(row['Nilai'] || row['nilai'] || '');
          return isNaN(val) || val < 0 || val > 100;
        });
        if (invalidScores.length > 0) {
          errors.push({
            type: 'error',
            message: `${invalidScores.length} baris memiliki nilai tidak valid (harus 0–100).`,
          });
        }
      }

      if (selectedTemplate.id === 'attendance') {
        const invalidAtt = data.filter((row) => {
          const h = parseInt(row['Hadir'] || row['hadir'] || '0');
          const i = parseInt(row['Izin'] || row['izin'] || '0');
          const s = parseInt(row['Sakit'] || row['sakit'] || '0');
          const a = parseInt(row['Alpha'] || row['alpha'] || '0');
          return isNaN(h) || isNaN(i) || isNaN(s) || isNaN(a) || h < 0 || i < 0 || s < 0 || a < 0;
        });
        if (invalidAtt.length > 0) {
          errors.push({
            type: 'error',
            message: `${invalidAtt.length} baris memiliki data kehadiran tidak valid (harus angka ≥ 0).`,
          });
        }
      }

      if (data.length === 0) {
        errors.push({ type: 'error', message: 'File tidak memiliki data. Pastikan file tidak kosong.' });
      }

      return errors;
    },
    [selectedTemplate]
  );

  /* ── File handling ──────────────────────────────────────────────── */
  const handleFile = useCallback(
    async (file) => {
      if (!file) return;

      const ext = file.name.split('.').pop().toLowerCase();
      if (!['csv', 'xlsx', 'xls'].includes(ext)) {
        setParseError('Format file tidak didukung. Gunakan CSV atau Excel (.xlsx/.xls).');
        return;
      }

      setUploadedFile(file);
      setIsParsing(true);
      setParseError(null);
      setParsedData(null);
      setValidationErrors([]);
      setPreviewPage(0);

      try {
        let result;
        if (ext === 'csv') {
          result = await parseCSV(file);
        } else {
          result = await parseExcel(file);
        }
        setParsedData(result);
        const errors = validateData(result.headers, result.data);
        setValidationErrors(errors);
        setCurrentStep(2);
      } catch (err) {
        setParseError(`Gagal membaca file: ${err.message}`);
      } finally {
        setIsParsing(false);
      }
    },
    [validateData]
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragActive(false);
      const file = e.dataTransfer.files[0];
      handleFile(file);
    },
    [handleFile]
  );

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  const onDragLeave = useCallback(() => {
    setDragActive(false);
  }, []);

  /* ── Import simulation ──────────────────────────────────────────── */
  const handleImport = useCallback(() => {
    if (!parsedData || !selectedTemplate) return;
    setIsImporting(true);

    // Simulate import delay
    setTimeout(() => {
      const entry = {
        id: Date.now(),
        template: selectedTemplate.label,
        templateId: selectedTemplate.id,
        fileName: uploadedFile?.name || 'unknown',
        rowCount: parsedData.totalRows,
        date: new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: validationErrors.some((e) => e.type === 'error') ? 'partial' : 'success',
      };
      setImportHistory((prev) => [entry, ...prev]);
      setIsImporting(false);
      setCurrentStep(3);
    }, 1800);
  }, [parsedData, selectedTemplate, uploadedFile, validationErrors]);

  /* ── Reset ──────────────────────────────────────────────────────── */
  const resetWizard = useCallback(() => {
    setCurrentStep(0);
    setSelectedTemplate(null);
    setUploadedFile(null);
    setParsedData(null);
    setParseError(null);
    setValidationErrors([]);
    setPreviewPage(0);
  }, []);

  /* ── Preview pagination ─────────────────────────────────────────── */
  const previewSlice = useMemo(() => {
    if (!parsedData) return [];
    const start = previewPage * PREVIEW_PER_PAGE;
    return parsedData.data.slice(start, start + PREVIEW_PER_PAGE);
  }, [parsedData, previewPage]);

  const totalPreviewPages = parsedData ? Math.ceil(parsedData.data.length / PREVIEW_PER_PAGE) : 0;

  const hasErrors = validationErrors.some((e) => e.type === 'error');

  /* ══════════════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════════════ */
  return (
    <div className="space-y-6 page-active">
      {/* ── Hero Banner ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 bottom-0 h-40 w-40 rounded-full bg-accent/10"
        />
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-light">
              SMA Patra Dharma · Manajemen Data
            </p>
            <h1 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight flex items-center gap-3">
              <Database size={28} />
              Import Data
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Upload file Excel atau CSV untuk mengimpor data nilai, kehadiran, dan data siswa ke dalam sistem.
            </p>
          </div>
        </div>
      </section>

      {/* ── Step Indicator ─────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          {STEPS.map((step, i) => (
            <div key={step} className="flex items-center gap-2 flex-1 last:flex-none">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all duration-300
                    ${
                      i < currentStep
                        ? 'bg-success text-white'
                        : i === currentStep
                          ? 'bg-primary text-white shadow-lg shadow-primary/25'
                          : 'bg-border-light text-text-muted'
                    }`}
                >
                  {i < currentStep ? <CheckCircle2 size={16} /> : i + 1}
                </div>
                <span
                  className={`text-xs font-medium hidden sm:block truncate ${
                    i === currentStep ? 'text-primary' : 'text-text-muted'
                  }`}
                >
                  {step}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className="flex-1 h-[2px] mx-1 hidden sm:block">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      i < currentStep ? 'bg-success' : 'bg-border-light'
                    }`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Step 0: Select template ────────────────────────────────── */}
      {currentStep === 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Pilih Jenis Data yang Akan Diimpor</h2>
            <p className="text-xs text-text-secondary mt-1">
              Pilih jenis data terlebih dahulu, lalu download template CSV jika diperlukan.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dataTemplates.map((t) => {
              const Icon = t.icon;
              const isSelected = selectedTemplate?.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTemplate(t)}
                  className={`relative rounded-2xl border-2 p-5 text-left transition-all duration-200 group card-hover
                    ${
                      isSelected
                        ? 'border-primary bg-primary-50 shadow-md shadow-primary/10'
                        : 'border-border-light bg-card hover:border-primary/30'
                    }`}
                >
                  {isSelected && (
                    <div className="absolute top-3 right-3">
                      <CheckCircle2 size={20} className="text-primary" />
                    </div>
                  )}
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: t.bgColor, color: t.color }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="text-sm font-semibold text-text-primary">{t.label}</h3>
                  <p className="text-xs text-text-secondary mt-1 leading-relaxed">{t.description}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadTemplate(t);
                      }}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:text-primary-light transition-colors"
                    >
                      <Download size={13} /> Download Template
                    </button>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Template preview */}
          {selectedTemplate && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Table2 size={16} className="text-primary" />
                  <span className="text-xs font-semibold text-text-primary">
                    Preview Template: {selectedTemplate.label}
                  </span>
                </div>
                <span className="text-[10px] text-text-muted">{selectedTemplate.columns.length} kolom</span>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table text-xs">
                  <thead>
                    <tr>
                      {selectedTemplate.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedTemplate.sampleData.map((row, i) => (
                      <tr key={i}>
                        {row.map((cell, j) => (
                          <td key={j} className="text-text-secondary">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 bg-primary-50/50 border-t border-border-light">
                <p className="text-[11px] text-text-secondary flex items-center gap-1.5">
                  <Info size={13} className="text-primary shrink-0" />
                  Data di atas hanyalah contoh. Pastikan file Anda mengikuti format kolom yang sama.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={() => selectedTemplate && setCurrentStep(1)}
              disabled={!selectedTemplate}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold transition-all duration-200
                ${
                  selectedTemplate
                    ? 'bg-primary text-white hover:bg-primary-light shadow-md shadow-primary/20'
                    : 'bg-border-light text-text-muted cursor-not-allowed'
                }`}
            >
              Lanjut Upload <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 1: Upload file ────────────────────────────────────── */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentStep(0)}
              className="text-xs text-text-secondary hover:text-primary font-medium"
            >
              ← Kembali
            </button>
            <span className="text-xs text-text-muted">|</span>
            <span className="text-xs font-semibold text-text-primary">
              Upload {selectedTemplate?.label}
            </span>
          </div>

          {/* Drop zone */}
          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`relative rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-300
              ${
                dragActive
                  ? 'border-primary bg-primary-50 scale-[1.01]'
                  : 'border-border hover:border-primary/40 hover:bg-primary-50/30'
              }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => handleFile(e.target.files[0])}
              className="hidden"
            />

            <div
              className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-all duration-300 ${
                dragActive ? 'bg-primary text-white scale-110' : 'bg-primary-50 text-primary'
              }`}
            >
              {isParsing ? (
                <RefreshCw size={28} className="animate-spin" />
              ) : (
                <FileUp size={28} />
              )}
            </div>

            {isParsing ? (
              <p className="text-sm font-semibold text-primary">Sedang memproses file...</p>
            ) : (
              <>
                <p className="text-sm font-semibold text-text-primary">
                  {dragActive ? 'Lepas file di sini' : 'Seret & lepas file di sini'}
                </p>
                <p className="text-xs text-text-secondary mt-1.5">
                  atau <span className="text-primary font-semibold">klik untuk memilih file</span>
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-light text-success text-[11px] font-semibold">
                    <FileSpreadsheet size={13} /> CSV
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-light text-success text-[11px] font-semibold">
                    <FileSpreadsheet size={13} /> XLSX
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-light text-success text-[11px] font-semibold">
                    <FileSpreadsheet size={13} /> XLS
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Parse Error */}
          {parseError && (
            <div className="flex items-start gap-3 rounded-xl bg-danger-light p-4">
              <AlertCircle size={18} className="text-danger shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-danger">Terjadi Kesalahan</p>
                <p className="text-xs text-red-700 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}

          {/* File info if uploaded but we're still on step 1 */}
          {uploadedFile && !isParsing && !parseError && (
            <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success-light/50 p-4">
              <FileSpreadsheet size={20} className="text-success" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-text-primary truncate">{uploadedFile.name}</p>
                <p className="text-[11px] text-text-secondary">{formatFileSize(uploadedFile.size)}</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setUploadedFile(null);
                  setParsedData(null);
                  setParseError(null);
                }}
                className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger-light transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: Preview & Validate ─────────────────────────────── */}
      {currentStep === 2 && parsedData && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentStep(1)}
                className="text-xs text-text-secondary hover:text-primary font-medium"
              >
                ← Kembali
              </button>
              <span className="text-xs text-text-muted">|</span>
              <span className="text-xs font-semibold text-text-primary">Preview Data</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-50 text-primary text-[11px] font-semibold">
                <FileSpreadsheet size={13} /> {uploadedFile?.name}
              </span>
              <span className="text-[11px] text-text-muted">
                {parsedData.totalRows} baris · {parsedData.headers.length} kolom
              </span>
            </div>
          </div>

          {/* Validation messages */}
          {validationErrors.length > 0 && (
            <div className="space-y-2">
              {validationErrors.map((err, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-3 rounded-xl p-4 ${
                    err.type === 'error'
                      ? 'bg-danger-light border border-danger/20'
                      : 'bg-warning-light border border-warning/20'
                  }`}
                >
                  <AlertCircle
                    size={16}
                    className={`shrink-0 mt-0.5 ${err.type === 'error' ? 'text-danger' : 'text-warning'}`}
                  />
                  <p
                    className={`text-xs ${err.type === 'error' ? 'text-red-800' : 'text-amber-800'}`}
                  >
                    {err.message}
                  </p>
                </div>
              ))}
            </div>
          )}

          {validationErrors.length === 0 && (
            <div className="flex items-start gap-3 rounded-xl bg-success-light border border-success/20 p-4">
              <CheckCircle2 size={16} className="text-success shrink-0 mt-0.5" />
              <p className="text-xs text-green-800">
                Semua data valid dan siap diimpor. Periksa kembali data di bawah sebelum melanjutkan.
              </p>
            </div>
          )}

          {/* Data preview table */}
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye size={16} className="text-primary" />
                <span className="text-xs font-semibold text-text-primary">
                  Preview Data ({parsedData.totalRows} baris)
                </span>
              </div>
              <span className="text-[10px] text-text-muted">
                Halaman {previewPage + 1} / {Math.max(totalPreviewPages, 1)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table text-xs">
                <thead>
                  <tr>
                    <th className="text-center w-12">#</th>
                    {parsedData.headers.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewSlice.map((row, i) => (
                    <tr key={i}>
                      <td className="text-center text-text-muted font-mono">
                        {previewPage * PREVIEW_PER_PAGE + i + 1}
                      </td>
                      {parsedData.headers.map((h) => (
                        <td key={h}>{row[h] || <span className="text-text-muted italic">kosong</span>}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPreviewPages > 1 && (
              <div className="px-5 py-3 border-t border-border-light flex items-center justify-between">
                <button
                  onClick={() => setPreviewPage((p) => Math.max(0, p - 1))}
                  disabled={previewPage === 0}
                  className="text-xs font-semibold text-primary disabled:text-text-muted disabled:cursor-not-allowed"
                >
                  ← Sebelumnya
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(totalPreviewPages, 5) }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => setPreviewPage(i)}
                      className={`w-7 h-7 rounded-lg text-[11px] font-semibold transition-colors ${
                        previewPage === i
                          ? 'bg-primary text-white'
                          : 'text-text-secondary hover:bg-primary-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setPreviewPage((p) => Math.min(totalPreviewPages - 1, p + 1))}
                  disabled={previewPage >= totalPreviewPages - 1}
                  className="text-xs font-semibold text-primary disabled:text-text-muted disabled:cursor-not-allowed"
                >
                  Berikutnya →
                </button>
              </div>
            )}
          </div>

          {/* Import button */}
          <div className="flex items-center justify-between">
            <button
              onClick={resetWizard}
              className="text-xs text-text-secondary hover:text-danger font-medium flex items-center gap-1.5"
            >
              <X size={14} /> Batalkan
            </button>
            <button
              onClick={handleImport}
              disabled={hasErrors || isImporting}
              className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-xs font-semibold transition-all duration-200
                ${
                  hasErrors
                    ? 'bg-border-light text-text-muted cursor-not-allowed'
                    : isImporting
                      ? 'bg-primary/80 text-white cursor-wait'
                      : 'bg-primary text-white hover:bg-primary-light shadow-md shadow-primary/20'
                }`}
            >
              {isImporting ? (
                <>
                  <RefreshCw size={15} className="animate-spin" /> Mengimport Data...
                </>
              ) : (
                <>
                  <Upload size={15} /> Import {parsedData.totalRows} Baris Data
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Success ────────────────────────────────────────── */}
      {currentStep === 3 && (
        <div className="rounded-2xl border border-success/20 bg-card overflow-hidden">
          <div className="p-8 text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-success-light flex items-center justify-center mb-4 animate-bounce">
              <CheckCircle2 size={32} className="text-success" />
            </div>
            <h2 className="text-lg font-semibold text-text-primary">Import Berhasil!</h2>
            <p className="text-sm text-text-secondary mt-2 max-w-md mx-auto">
              Data {selectedTemplate?.label} dari file <strong>{uploadedFile?.name}</strong> berhasil
              diimpor. {parsedData?.totalRows} baris data telah ditambahkan ke sistem.
            </p>
            <p className="text-xs text-text-muted mt-3">
              Catatan: Saat ini data hanya disimpan di sisi klien (frontend). Integrasi backend akan
              ditambahkan di tahap selanjutnya.
            </p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={resetWizard}
                className="inline-flex items-center gap-2 rounded-xl bg-primary text-white px-5 py-3 text-xs font-semibold hover:bg-primary-light transition-colors shadow-md shadow-primary/20"
              >
                <Upload size={15} /> Import Data Lain
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Import History ─────────────────────────────────────────── */}
      {importHistory.length > 0 && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border-light flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-primary" />
              <span className="text-xs font-semibold text-text-primary">Riwayat Import Sesi Ini</span>
            </div>
            <button
              onClick={() => setImportHistory([])}
              className="text-[11px] text-text-muted hover:text-danger font-medium"
            >
              Bersihkan
            </button>
          </div>
          <div className="divide-y divide-border-light">
            {importHistory.map((entry) => {
              const tmpl = dataTemplates.find((t) => t.id === entry.templateId);
              const Icon = tmpl?.icon || FileText;
              return (
                <div key={entry.id} className="px-5 py-3.5 flex items-center gap-4">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: tmpl?.bgColor || '#f5f7fb', color: tmpl?.color || '#536580' }}
                  >
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">{entry.template}</p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {entry.fileName} · {entry.rowCount} baris
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`status-badge text-[10px] ${
                        entry.status === 'success' ? 'success' : 'warning'
                      }`}
                    >
                      {entry.status === 'success' ? 'Berhasil' : 'Parsial'}
                    </span>
                    <p className="text-[10px] text-text-muted mt-1">{entry.date}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Info Panel ─────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center shrink-0">
            <Info size={18} />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-text-primary">Panduan Import Data</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-text-secondary leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                Download template CSV terlebih dahulu untuk memastikan format kolom sesuai.
              </li>
              <li className="flex items-start gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                File yang didukung: <strong>CSV</strong>, <strong>Excel (.xlsx)</strong>, dan <strong>.xls</strong>.
              </li>
              <li className="flex items-start gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                Pastikan baris pertama file berisi header/nama kolom yang sesuai template.
              </li>
              <li className="flex items-start gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                Data nilai harus berupa angka 0–100. Data kehadiran harus berupa angka positif.
              </li>
              <li className="flex items-start gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                Sistem akan memvalidasi data secara otomatis sebelum proses import dilakukan.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
