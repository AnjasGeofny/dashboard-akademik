import "../config.js";
import { randomBytes } from "node:crypto";
import { createPool, transaction, audit } from "./pool.js";
import { hashPassword } from "../modules/auth/crypto.js";
const [action, username, reason] = process.argv.slice(2);
if (!["create", "recover"].includes(action) || !username || !reason)
  throw new Error(
    'Gunakan npm run admin -- create|recover username "alasan/tiket verifikasi sekolah"',
  );
const db = createPool(
    process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL,
  ),
  temporary = randomBytes(18).toString("base64url");
try {
  await transaction(db, async (c) => {
    let user;
    if (action === "create")
      user = (
        await c.query(
          `INSERT INTO users(username,name,role,password_hash,temporary_expires_at) VALUES($1,$2,'management',$3,now()+interval '24 hours') RETURNING id`,
          [username.toLowerCase(), username, await hashPassword(temporary)],
        )
      ).rows[0];
    else {
      user = (
        await c.query(
          `UPDATE users SET password_hash=$1,must_change_password=true,temporary_expires_at=now()+interval '24 hours',mfa_enabled=false,mfa_secret=NULL,mfa_last_step=-1,auth_version=auth_version+1 WHERE username=$2 AND role='management' RETURNING id`,
          [await hashPassword(temporary), username.toLowerCase()],
        )
      ).rows[0];
      if (!user) throw new Error("Akun pengelola tidak ditemukan.");
      await c.query("DELETE FROM sessions WHERE user_id=$1", [user.id]);
      await c.query("DELETE FROM recovery_codes WHERE user_id=$1", [user.id]);
    }
    await audit(
      c,
      null,
      `operator_${action}`,
      "users",
      user.id,
      { reason },
      true,
    );
  });
  console.log(`Kata sandi sementara (24 jam, tampil sekali): ${temporary}`);
} finally {
  await db.end();
}
