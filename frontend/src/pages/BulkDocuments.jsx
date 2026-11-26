import { useState, useRef } from "react";
import { api } from "../services/api";

export default function BulkDocuments({ type, onBack }) {
  const [waiting, setWaiting] = useState(false);
  const [rows, setRows] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  async function preview(files) {
    if (lock.current) return;
    lock.current = true;
    setRows([]);
    setError("");
    setBusy(true);
    try {
      if (!files.length) return;
      const result = await api("/document-uploads/" + type + "/preview", {
        method: "POST",
        body: { names: files.map((f) => f.name) },
      });
      setRows(
        result.data.map((row, i) => {
          const error =
            files[i].size > 1048576 ? "Ukuran melebihi 1 MB." : row.error;
          return {
            ...row,
            file: files[i],
            error,
            selected: !error && row.version === "baru",
          };
        }),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function save() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      for (const row of rows.filter((r) => r.selected)) {
        const body = new FormData();
        body.append("version", row.version);
        body.append("file", row.file);
        try {
          try {
            await api("/document-uploads/" + type, { method: "POST", body });
          } catch (e) {
            if (e.code !== "RATE_LIMIT") throw e;
            setWaiting(true);
            await new Promise((resolve) => setTimeout(resolve, 61000));
            setWaiting(false);
            await api("/document-uploads/" + type, { method: "POST", body });
          }
          setRows((current) =>
            current.map((r) =>
              r === row ? { ...r, selected: false, done: true } : r,
            ),
          );
        } catch (e) {
          setError(row.name + " — " + e.message);
          break;
        }
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <button
        type="button"
        className="btn-secondary"
        disabled={busy}
        onClick={onBack}
      >
        Kembali ke pilihan impor
      </button>
      <h2 className="font-semibold">
        Unggah {type === "tka" ? "Hasil TKA" : "E-Ijazah"}
      </h2>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Pilih PDF bernama NIS.pdf (maks. 1 MB per file)
          <input
            className="field"
            type="file"
            multiple
            accept=".pdf"
            disabled={busy}
            onChange={(e) => {
              preview(Array.from(e.target.files));
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {rows.length > 0 && (
        <>
          <div className="max-h-96 overflow-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Simpan</th>
                  <th>File</th>
                  <th>NIS</th>
                  <th>Siswa</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={"Pilih " + row.name}
                        disabled={busy || !!row.error || row.done}
                        checked={row.selected}
                        onChange={(e) =>
                          setRows(
                            rows.map((r, j) =>
                              i === j
                                ? { ...r, selected: e.target.checked }
                                : r,
                            ),
                          )
                        }
                      />
                    </td>
                    <td>{row.name}</td>
                    <td>{row.nis}</td>
                    <td>{row.student}</td>
                    <td>
                      {row.error ||
                        (row.done
                          ? "Tersimpan"
                          : row.version === "baru"
                            ? "Baru"
                            : "Pilih untuk mengganti dokumen lama")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            className="btn-primary"
            disabled={busy || !rows.some((r) => r.selected)}
            onClick={save}
          >
            Simpan dokumen terpilih
          </button>
        </>
      )}
      {busy && (
        <p role="status">
          {waiting
            ? "Menunggu batas unggah. Proses dilanjutkan otomatis."
            : "Memproses dokumen…"}
        </p>
      )}
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
