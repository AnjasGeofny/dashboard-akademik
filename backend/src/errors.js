export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}
export const fail = (status, code, message) => {
  throw new HttpError(status, code, message);
};
export function errorHandler(error, req, res, _next) {
  const validation = error.name === "ZodError";
  const conflict = ["23505", "23503", "23514", "P0001"].includes(error.code);
  const status = validation
    ? 400
    : conflict
      ? 409
      : error.code === "LIMIT_FILE_SIZE"
        ? 413
        : error.status || 500;
  if (status >= 500)
    console.error(
      JSON.stringify({
        event: "request_failed",
        request_id: req.id,
        code: error.code || "INTERNAL",
      }),
    );
  res.status(status).json({
    error: {
      code: validation
        ? "VALIDATION"
        : conflict
          ? "DATA_CONFLICT"
          : error.code || "INTERNAL",
      message: validation
        ? "Isian tidak sesuai."
        : conflict
          ? "Data bertentangan dengan aturan atau referensi yang tersedia."
          : status >= 500
            ? "Layanan sedang mengalami gangguan."
            : error.message,
      details: validation
        ? error.issues.map((i) => ({ path: i.path, message: i.message }))
        : error.details,
      request_id: req.id,
    },
  });
}
