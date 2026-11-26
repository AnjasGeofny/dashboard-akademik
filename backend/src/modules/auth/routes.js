import { Router } from "express";
import { z } from "zod";
import { transaction, audit } from "../../db/pool.js";
import { fail } from "../../errors.js";
import { token, digest, hashPassword, verifyPassword } from "./crypto.js";
import {
  issueSession,
  limit,
  cookieName,
  cookieOptions,
  requireAuth,
  management,
  reauthWindowMs,
  securityEvent,
} from "../../middleware/security.js";
const password = z.string().min(15).max(128);
const credentials = z
  .object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(1).max(128),
  })
  .strict();
const safeUser = (u) => ({
  id: u.id,
  name: u.student_name ?? u.name,
  username: u.username,
  role: u.role,
  student_id: u.student_id,
  uses_initial_password: u.uses_initial_password,
});
export function authRoutes(db, config) {
  const router = Router();
  const dummy = hashPassword(token());
  router.get("/csrf", async (req, res) => {
    const s = req.session || (await issueSession(db, config, res));
    res.json({ csrf_token: s.csrf_token });
  });
  router.get("/me", requireAuth, (req, res) =>
    res.json({ user: safeUser(req.user) }),
  );
  router.post("/login", async (req, res) => {
    const input = credentials.parse(req.body);
    const key = `login-account:${digest(input.username.toLowerCase())}`;
    res.set("Retry-After", "900");
    await limit(
      db,
      `login-ip:${digest(req.ip)}`,
      config.limits?.loginIp ?? 100,
      900,
    );
    const {
      rows: [blocked],
    } = await db.query(
      "SELECT count FROM rate_limits WHERE key=$1 AND expires_at>now()",
      [key],
    );
    if (blocked?.count >= (config.limits?.loginAccount ?? 5))
      fail(429, "RATE_LIMIT", "Terlalu banyak percobaan. Coba lagi nanti.");
    const {
      rows: [u],
    } = await db.query(
      "SELECT u.*,s.name AS student_name FROM users u LEFT JOIN students s ON s.id=u.student_id WHERE u.username=$1",
      [input.username.toLowerCase()],
    );
    const valid = await verifyPassword(
      u?.password_hash || (await dummy),
      input.password,
    );
    if (
      !valid ||
      !u?.active ||
      (u.must_change_password &&
        (!u.temporary_expires_at ||
          new Date(u.temporary_expires_at) < new Date()))
    ) {
      await limit(db, key, 100000, 900);
      await securityEvent(db, u?.id, "login_failed");
      fail(401, "LOGIN_FAILED", "Username atau kata sandi tidak valid.");
    }
    await db.query("DELETE FROM rate_limits WHERE key=$1", [key]);
    const stage = u.must_change_password ? "password" : "full";
    await db.query("DELETE FROM sessions WHERE token_hash=$1", [
      req.session.token_hash,
    ]);
    const s = await issueSession(db, config, res, u, stage);
    await securityEvent(db, u.id, "password_verified");
    if (stage === "full") await securityEvent(db, u.id, "login_success");
    res.removeHeader("Retry-After");
    res.json({
      stage,
      csrf_token: s.csrf_token,
      ...(stage === "full" ? { user: safeUser(u) } : {}),
    });
  });
  router.post("/change-password", async (req, res) => {
    const input = z
      .object({ password, current_password: z.string().max(128) })
      .strict()
      .parse(req.body);
    if (!req.user || !["password", "full"].includes(req.session.stage))
      fail(401, "AUTH_REQUIRED", "Masuk terlebih dahulu.");
    await limit(db, `password:${req.user.id}`, 5, 900);
    if (!(await verifyPassword(req.user.password_hash, input.current_password)))
      fail(401, "LOGIN_FAILED", "Kata sandi lama tidak valid.");
    if (
      req.user.uses_initial_password &&
      input.password === input.current_password
    )
      fail(
        400,
        "PASSWORD_UNCHANGED",
        "Pilih kata sandi yang berbeda dari kata sandi awal.",
      );
    const hash = await hashPassword(input.password);
    const u = await transaction(db, async (c) => {
      const {
        rows: [u],
      } = await c.query(
        "UPDATE users SET password_hash=$1,must_change_password=false,uses_initial_password=false,temporary_expires_at=NULL,auth_version=auth_version+1 WHERE id=$2 AND auth_version=$3 RETURNING *",
        [hash, req.user.id, req.user.auth_version],
      );
      if (!u)
        fail(409, "ACCOUNT_CHANGED", "Akun berubah. Silakan masuk kembali.");
      await c.query("DELETE FROM sessions WHERE user_id=$1", [u.id]);
      await audit(c, u.id, "password_changed", null, null, null, true);
      return u;
    });
    res.clearCookie(cookieName(config), cookieOptions(config));
    res.json({
      message: "Kata sandi diperbarui. Silakan masuk kembali.",
      user_id: u.id,
    });
  });
  router.post("/reauthenticate", requireAuth, management, async (req, res) => {
    const { password } = z
      .object({ password: z.string().min(1).max(128) })
      .strict()
      .parse(req.body);
    await limit(db, `reauth:${req.user.id}`, 5, 300);
    if (!(await verifyPassword(req.user.password_hash, password))) {
      await securityEvent(db, req.user.id, "reauth_failed");
      fail(401, "REAUTH_FAILED", "Kata sandi tidak valid.");
    }
    await transaction(db, async (c) => {
      const session = await c.query(
        "UPDATE sessions SET reauthenticated_at=now() WHERE token_hash=$1 AND auth_version=$2 AND expires_at>now()",
        [req.session.token_hash, req.user.auth_version],
      );
      if (!session.rowCount) fail(401, "AUTH_REQUIRED", "Silakan masuk kembali.");
      await audit(c, req.user.id, "reauth_success", null, null, null, true);
    });
    res.json({ message: "Verifikasi ulang berhasil.", valid_for_ms: reauthWindowMs });
  });
  router.post("/logout", async (req, res) => {
    await db.query("DELETE FROM sessions WHERE token_hash=$1", [
      req.session.token_hash,
    ]);
    if (req.user) await securityEvent(db, req.user.id, "logout");
    res.clearCookie(cookieName(config), cookieOptions(config));
    res.json({ message: "Anda telah keluar." });
  });
  return router;
}
