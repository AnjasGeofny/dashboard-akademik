import { useEffect, useId, useRef, useState } from "react";

export default function DeleteConfirmationDialog({
  title,
  description,
  confirmLabel,
  requirePassword = false,
  onCancel,
  onDelete,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const submitting = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current.focus();
    return () => dialog.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    try {
      await onDelete(new FormData(form).get("password"));
    } catch (e) {
      form.reset();
      setError(e.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 text-text-primary backdrop:bg-sidebar/65 sm:p-6"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <form onSubmit={submit} className="space-y-4">
        <h2
          id={titleId}
          className="break-words text-lg font-semibold"
        >
          {title}
        </h2>
        <p
          id={descriptionId}
          className="text-sm text-text-secondary"
        >
          {description}
        </p>
        {requirePassword && (
          <label className="block text-sm font-medium">
            Kata sandi pengelola
            <input
              className="field"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              disabled={busy}
              required
            />
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            className="btn-secondary"
            disabled={busy}
            onClick={onCancel}
          >
            Batal
          </button>
          <button
            className="btn-primary bg-danger hover:brightness-95"
            disabled={busy}
          >
            {busy ? "Menghapus…" : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
