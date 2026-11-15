export function getStatusColor(status) {
  return (
    {
      Baik: "success",
      "Perlu Dipantau": "warning",
      "Perlu Perhatian": "danger",
    }[status] || "default"
  );
}
