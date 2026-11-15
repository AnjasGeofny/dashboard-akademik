import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { extname } from "node:path";
import { fail } from "../../errors.js";
export function driveFileId(value) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== "https:" ||
      u.hostname !== "drive.google.com" ||
      u.username ||
      u.password ||
      u.port
    )
      return null;
    const match = u.pathname.match(
      /^\/file\/d\/([a-zA-Z0-9_-]+)(?:\/(?:view|preview))?\/?$/,
    );
    const id =
      match?.[1] ||
      (["/open", "/uc"].includes(u.pathname) ? u.searchParams.get("id") : null);
    return id && /^[\w-]{10,200}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
export async function normalizeFile(file) {
  const ext = extname(file.originalname).toLowerCase(),
    b = file.buffer;
  const formats = {
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
    ".png": "png",
    ".webp": "webp",
  };
  if (ext === ".pdf") {
    if (
      file.mimetype !== "application/pdf" ||
      b.subarray(0, 5).toString() !== "%PDF-"
    )
      fail(400, "FILE_TYPE", "Isi berkas bukan PDF.");
    let doc;
    try {
      doc = await PDFDocument.load(b, { ignoreEncryption: false });
    } catch {
      fail(400, "FILE_INVALID", "PDF rusak atau terenkripsi.");
    }
    if (doc.getPageCount() > 100)
      fail(400, "FILE_PAGES", "Maksimal 100 halaman.");
    return { buffer: b, mime: "application/pdf", extension: "pdf" };
  }
  if (!formats[ext]) fail(400, "FILE_TYPE", "Hanya PDF, JPEG, PNG, atau WebP.");
  try {
    const image = sharp(b, { limitInputPixels: 16000000, animated: false }),
      meta = await image.metadata();
    if (
      meta.format !== formats[ext] ||
      file.mimetype !== `image/${formats[ext]}`
    )
      fail(400, "FILE_TYPE", "Jenis berkas tidak sesuai isinya.");
    const buffer = await image.rotate().toFormat(meta.format).toBuffer();
    if (buffer.length > 1048576)
      fail(400, "FILE_SIZE", "Berkas hasil normalisasi melebihi 1 MB.");
    return { buffer, mime: `image/${meta.format}`, extension: meta.format };
  } catch (e) {
    if (e.status) throw e;
    fail(400, "FILE_INVALID", "Gambar tidak valid atau terlalu besar.");
  }
}
export async function storage(config, path, options = {}) {
  if (!config.supabaseUrl || !config.storageKey)
    fail(503, "STORAGE_UNAVAILABLE", "Penyimpanan berkas belum dikonfigurasi.");
  const url = new URL(config.supabaseUrl);
  if (url.protocol !== "https:")
    fail(503, "STORAGE_CONFIG", "Konfigurasi storage tidak valid.");
  const result = await fetch(`${url.origin}/storage/v1/${path}`, {
    ...options,
    headers: {
      apikey: config.storageKey,
      Authorization: `Bearer ${config.storageKey}`,
      ...options.headers,
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!result.ok)
    fail(502, "STORAGE_ERROR", "Penyimpanan berkas tidak dapat diakses.");
  return result;
}
