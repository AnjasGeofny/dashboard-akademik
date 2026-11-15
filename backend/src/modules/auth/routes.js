import { Router } from "express";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { transaction, audit } from "../../db/pool.js";
import { fail } from "../../errors.js";
import {
  token,
  digest,
  hashPassword,
  verifyPassword,
  encrypt,
  decrypt,
  createTotp,
  verifyTotp,
} from "./crypto.js";
import {
  issueSession,
  limit,
  cookieName,
  cookieOptions,
  requireAuth,
  management,
  recentAuth,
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
  name: u.name,
  username: u.username,
  role: u.role,
  student_id: u.student_id,
});
async function consumeFactor(db, u, code, key) {
  if (!u.mfa_enabled || !u.mfa_secret) return false;
  const step = verifyTotp(decrypt(u.mfa_secret, key), code, u.mfa_last_step);
  if (step !== null) {
    await db.query("UPDATE users SET mfa_last_step=$1 WHERE id=$2", [
      step,
      u.id,
    ]);
    return true;
  }
  return (
    (
      await db.query(
        "DELETE FROM recovery_codes WHERE user_id=$1 AND code_hash=$2 RETURNING user_id",
        [u.id, digest(code)],
      )
    ).rowCount === 1
  );
}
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
    } = await db.query("SELECT * FROM users WHERE username=$1", [
      input.username.toLowerCase(),
    ]);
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
    const stage =
      u.role === "management"
        ? "mfa"
        : u.must_change_password
          ? "password"
          : "full";
    await db.query("DELETE FROM sessions WHERE token_hash=$1", [
      req.session.token_hash,
    ]);
    const s = await issueSession(db, config, res, u, stage);
    await securityEvent(db, u.id, "password_verified");
    if (stage === "full") await securityEvent(db, u.id, "login_success");
    res.removeHeader("Retry-After");
    res.json({
      stage,
      mfa_enrolled: u.mfa_enabled,
      csrf_token: s.csrf_token,
      ...(stage === "full" ? { user: safeUser(u) } : {}),
    });
  });
  router.post("/mfa/setup", async (req, res) => {
    if (
      req.session.stage !== "mfa" ||
      req.user?.role !== "management" ||
      req.user.mfa_enabled
    )
      fail(403, "FORBIDDEN", "Pendaftaran MFA tidak tersedia.");
    const totp = createTotp(req.user.username);
    const secret = req.session.pending_secret
      ? decrypt(req.session.pending_secret, config.key)
      : totp.secret.base32;
    await db.query(
      "UPDATE sessions SET pending_secret=$1 WHERE token_hash=$2",
      [encrypt(secret, config.key), req.session.token_hash],
    );
    res.json({ secret, uri: createTotp(req.user.username, secret).toString() });
  });
  router.post("/mfa/verify", async (req, res) => {
    const { code } = z
      .object({ code: z.string().min(6).max(100) })
      .strict()
      .parse(req.body);
    if (req.session.stage !== "mfa" || !req.user)
      fail(403, "FORBIDDEN", "Tantangan MFA tidak tersedia.");
    const result = await transaction(db, async (c) => {
      const {
        rows: [s],
      } = await c.query(
        "SELECT * FROM sessions WHERE token_hash=$1 AND expires_at>now() FOR UPDATE",
        [req.session.token_hash],
      );
      if (!s || s.attempts >= 5) return null;
      await c.query(
        "UPDATE sessions SET attempts=attempts+1 WHERE token_hash=$1",
        [s.token_hash],
      );
      const {
        rows: [u],
      } = await c.query("SELECT * FROM users WHERE id=$1 FOR UPDATE", [
        req.user.id,
      ]);
      if (!u.active || u.auth_version !== s.auth_version) return null;
      let codes;
      if (!u.mfa_enabled) {
        if (!s.pending_secret) return null;
        const step = verifyTotp(decrypt(s.pending_secret, config.key), code);
        if (step === null) return null;
        codes = Array.from({ length: 10 }, () =>
          randomBytes(12).toString("hex"),
        );
        await c.query(
          "UPDATE users SET mfa_enabled=true,mfa_secret=$1,mfa_last_step=$2 WHERE id=$3",
          [s.pending_secret, step, u.id],
        );
        for (const value of codes)
          await c.query("INSERT INTO recovery_codes VALUES($1,$2)", [
            u.id,
            digest(value),
          ]);
      } else if (!(await consumeFactor(c, u, code, config.key))) return null;
      await c.query("DELETE FROM sessions WHERE token_hash=$1", [s.token_hash]);
      await audit(c, u.id, "mfa_verified", null, null, null, true);
      return { u, codes };
    });
    if (!result) {
      await securityEvent(db, req.user.id, "mfa_failed");
      fail(
        401,
        "MFA_INVALID",
        "Kode salah, sudah digunakan, atau tantangan berakhir.",
      );
    }
    const stage = result.u.must_change_password ? "password" : "full";
    const s = await issueSession(db, config, res, result.u, stage, true);
    if (stage === "full") await securityEvent(db, result.u.id, "login_success");
    res.json({
      stage,
      csrf_token: s.csrf_token,
      recovery_codes: result.codes,
      ...(stage === "full" ? { user: safeUser(result.u) } : {}),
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
    const hash = await hashPassword(input.password);
    const u = await transaction(db, async (c) => {
      const {
        rows: [u],
      } = await c.query(
        "UPDATE users SET password_hash=$1,must_change_password=false,temporary_expires_at=NULL,auth_version=auth_version+1 WHERE id=$2 RETURNING *",
        [hash, req.user.id],
      );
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
  router.post("/reauthenticate", requireAuth, async (req, res) => {
    const input = z
      .object({ password: z.string().max(128), code: z.string().max(100) })
      .strict()
      .parse(req.body);
    await limit(db, `reauth:${req.user.id}`, 5, 300);
    const ok = await transaction(db, async (c) => {
      const {
        rows: [u],
      } = await c.query("SELECT * FROM users WHERE id=$1 FOR UPDATE", [
        req.user.id,
      ]);
      if (
        !(await verifyPassword(u.password_hash, input.password)) ||
        !(await consumeFactor(c, u, input.code, config.key))
      )
        return false;
      await c.query(
        "UPDATE sessions SET reauthenticated_at=now() WHERE token_hash=$1",
        [req.session.token_hash],
      );
      return true;
    });
    await securityEvent(
      db,
      req.user.id,
      ok ? "reauth_success" : "reauth_failed",
    );
    if (!ok) fail(401, "REAUTH_FAILED", "Verifikasi ulang gagal.");
    res.json({ message: "Verifikasi ulang berhasil." });
  });
  router.post(
    "/mfa/reset",
    requireAuth,
    management,
    recentAuth,
    async (req, res) => {
      await transaction(db, async (c) => {
        await c.query(
          "UPDATE users SET mfa_enabled=false,mfa_secret=NULL,mfa_last_step=-1,auth_version=auth_version+1 WHERE id=$1",
          [req.user.id],
        );
        await c.query("DELETE FROM recovery_codes WHERE user_id=$1", [
          req.user.id,
        ]);
        await c.query("DELETE FROM sessions WHERE user_id=$1", [req.user.id]);
        await audit(c, req.user.id, "mfa_reset", null, null, null, true);
      });
      res.clearCookie(cookieName(config), cookieOptions(config));
      res.json({ message: "Masuk kembali untuk mendaftarkan authenticator." });
    },
  );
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
