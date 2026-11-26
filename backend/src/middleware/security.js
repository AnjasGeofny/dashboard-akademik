import { randomUUID } from "node:crypto";
import { digest, token, same } from "../modules/auth/crypto.js";
import { fail } from "../errors.js";
import { audit } from "../db/pool.js";
export const reauthWindowMs = 5 * 60 * 1000;
export const cookieName = (config) =>
  config.production ? "__Host-simonaka_session" : "simonaka_session";
export function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.production,
    sameSite: "lax",
    path: "/",
  };
}
export async function issueSession(
  db,
  config,
  res,
  user = null,
  stage = "anonymous",
) {
  const raw = token(),
    csrf = token();
  const {
    rows: [session],
  } = await db.query(
    `INSERT INTO sessions(token_hash,user_id,csrf_token,stage,auth_version,expires_at)
    VALUES($1,$2,$3,$4,$5,now()+($6::int * interval '1 minute')) RETURNING *`,
    [
      digest(raw),
      user?.id || null,
      csrf,
      stage,
      user?.auth_version || null,
      ["anonymous", "full"].includes(stage) ? 480 : 5,
    ],
  );
  res.cookie(cookieName(config), raw, cookieOptions(config));
  return session;
}
export async function limit(db, key, max, seconds) {
  const {
    rows: [r],
  } = await db.query(
    `INSERT INTO rate_limits(key,count,expires_at) VALUES($1,1,now()+$2*interval '1 second')
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_limits.expires_at<now() THEN 1 ELSE rate_limits.count+1 END,
    expires_at=CASE WHEN rate_limits.expires_at<now() THEN excluded.expires_at ELSE rate_limits.expires_at END RETURNING count`,
    [key, seconds],
  );
  if (r.count > max)
    fail(429, "RATE_LIMIT", "Terlalu banyak percobaan. Coba lagi nanti.");
}
export function sessionMiddleware(db, config) {
  return async (req, res, next) => {
    req.id = randomUUID();
    res.set("X-Request-ID", req.id);
    res.set("Cache-Control", "no-store");
    res.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    const raw = (req.headers.cookie || "")
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(`${cookieName(config)}=`))
      ?.split("=")[1];
    if (raw) {
      const {
        rows: [s],
      } = await db.query(
        `SELECT s.*,row_to_json(u) AS account,st.name AS student_name FROM sessions s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN students st ON st.id=u.student_id
        WHERE token_hash=$1 AND s.expires_at>now() AND s.last_seen_at>now()-interval '30 minutes'`,
        [digest(raw)],
      );
      if (
        s &&
        (!s.user_id ||
          (s.account.active && s.auth_version === s.account.auth_version))
      ) {
        req.session = s;
        req.user = s.account;
        if(req.user && s.student_name)req.user.name=s.student_name;
        await db.query(
          "UPDATE sessions SET last_seen_at=now() WHERE token_hash=$1",
          [s.token_hash],
        );
      }
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      if (
        req.get("origin") !== config.origin ||
        !same(req.get("x-csrf-token"), req.session?.csrf_token)
      )
        fail(403, "CSRF", "Sesi formulir tidak valid. Muat ulang halaman.");
    }
    next();
  };
}
export function requireAuth(req, _res, next) {
  if (
    !req.user ||
    req.session.stage !== "full" ||
    req.user.must_change_password
  )
    fail(401, "AUTH_REQUIRED", "Silakan masuk dan selesaikan verifikasi akun.");
  next();
}
export function management(req, _res, next) {
  if (req.user?.role !== "management")
    fail(403, "FORBIDDEN", "Hanya pengelola yang dapat mengubah data.");
  next();
}
export function ownStudent(req, studentId) {
  if (req.user.role === "student" && req.user.student_id !== studentId)
    fail(404, "NOT_FOUND", "Data tidak ditemukan.");
}
export function recentAuth(req, _res, next) {
  if (
    !req.session.reauthenticated_at ||
    Date.now() - new Date(req.session.reauthenticated_at).getTime() >= reauthWindowMs
  )
    fail(
      403,
      "REAUTH_REQUIRED",
      "Masukkan kembali kata sandi untuk mengelola akun.",
    );
  next();
}
export function traffic(db, config) {
  return async (req, res, next) => {
    res.set("Retry-After", "60");
    await limit(
      db,
      `api:${req.session.token_hash}:${req.method === "GET" ? "read" : "write"}`,
      req.method === "GET"
        ? (config.limits?.read ?? 120)
        : (config.limits?.write ?? 30),
      60,
    );
    res.removeHeader("Retry-After");
    next();
  };
}
export async function securityEvent(db, user, action) {
  await audit(db, user, action, null, null, null, true);
}
