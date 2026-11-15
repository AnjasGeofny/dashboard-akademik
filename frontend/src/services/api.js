let csrfToken = null;
export function clearSession() {
  csrfToken = null;
  window.dispatchEvent(new Event("simonaka:logout"));
}
export async function api(path, options = {}) {
  const method = options.method || "GET";
  if (method !== "GET" && !csrfToken) {
    const r = await fetch("/api/v1/auth/csrf", { credentials: "same-origin" });
    if (!r.ok) throw new Error("Sesi tidak dapat dibuat.");
    csrfToken = (await r.json()).csrf_token;
  }
  const isForm = options.body instanceof FormData;
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(options.body && !isForm
        ? { "Content-Type": "application/json" }
        : {}),
      ...(method !== "GET" ? { "X-CSRF-Token": csrfToken } : {}),
      ...options.headers,
    },
    body: options.body && !isForm ? JSON.stringify(options.body) : options.body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error?.message || "Permintaan gagal.");
    error.code = payload.error?.code;
    error.details = payload.error?.details;
    if (error.code === "CSRF") csrfToken = null;
    if (error.code === "AUTH_REQUIRED") clearSession();
    throw error;
  }
  if (payload.csrf_token) csrfToken = payload.csrf_token;
  return payload;
}
export async function allPages(path, signal) {
  const rows = [];
  let page = 1;
  for (;;) {
    const result = await api(
      `${path}${path.includes("?") ? "&" : "?"}limit=100&page=${page}`,
      { signal },
    );
    rows.push(...result.data);
    if (rows.length >= result.total || result.data.length < 100) return rows;
    page++;
  }
}
