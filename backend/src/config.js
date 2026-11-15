import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
export function getConfig(env = process.env) {
  const positive = (name, fallback) => {
    const value = Number(env[name] || fallback);
    if (!Number.isSafeInteger(value) || value < 1)
      throw new Error(`${name} harus bilangan bulat positif.`);
    return value;
  };
  const production = env.NODE_ENV === "production";
  const origin = new URL(env.APP_ORIGIN || "http://localhost:5173").origin;
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL wajib diisi.");
  const key = Buffer.from(env.MFA_ENCRYPTION_KEY || "", "base64");
  if (key.length !== 32)
    throw new Error("MFA_ENCRYPTION_KEY harus berupa 32 byte base64.");
  if (production && !origin.startsWith("https://"))
    throw new Error("HTTPS wajib pada produksi.");
  if (production && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY))
    throw new Error("Storage privat wajib dikonfigurasi untuk produksi.");
  return {
    production,
    origin,
    key,
    port: Number(env.PORT || 3000),
    databaseUrl: env.DATABASE_URL,
    trustProxy: env.TRUST_PROXY === "1" ? 1 : false,
    cspReportOnly: env.CSP_REPORT_ONLY === "true",
    supabaseUrl: env.SUPABASE_URL || "",
    storageKey: env.SUPABASE_SERVICE_KEY || "",
    bucket: env.STORAGE_BUCKET || "certificates",
    allowImports: env.ALLOW_IMPORTS !== "false",
    limits: {
      loginAccount: positive("RATE_LOGIN_ACCOUNT", 5),
      loginIp: positive("RATE_LOGIN_IP", 100),
      read: positive("RATE_API_READ", 120),
      write: positive("RATE_API_WRITE", 30),
      upload: positive("RATE_UPLOAD", 5),
      csrf: positive("RATE_CSRF", 300),
    },
  };
}
