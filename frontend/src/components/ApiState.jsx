export default function ApiState({ loading, error, retry, children }) {
  if (loading)
    return (
      <p role="status" className="py-8 text-text-secondary">
        Memuat data…
      </p>
    );
  if (error)
    return (
      <div role="alert" className="space-y-3 py-6">
        <p className="text-danger">{error.message || error}</p>
        <button className="btn-secondary" onClick={retry}>
          Coba lagi
        </button>
      </div>
    );
  return children;
}
