import { useState } from "react";
import AccountVerification from "./AccountVerification";
import { api } from "../services/api";

function downloadExcel(file) {
  const bytes = Uint8Array.from(atob(file), (character) => character.charCodeAt(0));
  const url = URL.createObjectURL(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Akun_Siswa_Baru.xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function ImportAccountDownload({ batch, accountFile, onDownloaded }) {
  const [verifying, setVerifying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const available = batch.account_export_available;

  async function runVerification(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      if (e.code === "EXPORT_UNAVAILABLE") setVerifying(false);
    } finally {
      setBusy(false);
    }
  }
  async function downloadFromHistory() {
    const { accounts_xlsx } = await api(`/imports/${batch.id}/accounts`, { method: "POST" });
    downloadExcel(accounts_xlsx);
    setVerifying(false);
  }
  function startDownload() {
    setError("");
    if (accountFile) {
      downloadExcel(accountFile);
      onDownloaded();
    } else {
      setVerifying(true);
    }
  }

  return (
    <div className="mx-auto mt-4 max-w-2xl space-y-3">
      <p>{batch.result.accounts_created} akun siswa baru aktif.</p>
      {accountFile || available ? (
        <>
          <p className="text-sm text-text-secondary">
            {available
              ? "File dapat diunduh selama riwayat impor ini tersimpan."
              : "Unduh file akun sebelum meninggalkan halaman ini."}
          </p>
          {verifying ? (
            <div className="space-y-2 text-left">
              <AccountVerification
                description="Konfirmasi kata sandi untuk mengunduh file akun siswa."
                onVerified={downloadFromHistory}
                run={runVerification}
                busy={busy}
              />
              <button type="button" className="btn-secondary" disabled={busy} onClick={() => {
                setVerifying(false);
                setError("");
              }}>
                Batal
              </button>
            </div>
          ) : (
            <button type="button" className="btn-secondary" onClick={startDownload}>
              Unduh daftar akun baru
            </button>
          )}
        </>
      ) : (
        <p className="text-sm text-text-secondary">
          File kata sandi awal untuk impor ini sudah tidak tersedia. Pengelola
          dapat mereset sandi di Kelola Akun.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
