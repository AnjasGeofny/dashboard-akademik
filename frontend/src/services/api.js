let csrfToken = null;
export function clearSession() {
  csrfToken = null;
  window.dispatchEvent(new Event("simonaka:logout"));
}
export async function api(path, options = {}) {
  const method = options.method || "GET";
  const needsCsrf = !["GET", "HEAD", "OPTIONS"].includes(method);
  const isForm = options.body instanceof FormData;
  const request = async () => {
    let token = csrfToken;
    if (needsCsrf && !token) {
      const r = await fetch("/api/v1/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
        signal: options.signal,
      });
      if (!r.ok) throw new Error("Sesi tidak dapat dibuat.");
      token = (await r.json()).csrf_token;
      csrfToken = token;
    }
    const headers = new Headers(options.headers);
    if (options.body && !isForm && !headers.has("Content-Type"))
      headers.set("Content-Type", "application/json");
    if (needsCsrf) headers.set("X-CSRF-Token", token);
    const response = await fetch(`/api/v1${path}`, {
      ...options,
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers,
      body: options.body && !isForm ? JSON.stringify(options.body) : options.body,
    });
    return { response, payload: await response.json().catch(() => ({})) };
  };
  let { response, payload } = await request();
  if (
    path === "/auth/login" &&
    method === "POST" &&
    response.status === 403 &&
    payload.error?.code === "CSRF"
  ) {
    csrfToken = null;
    ({ response, payload } = await request());
  }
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
