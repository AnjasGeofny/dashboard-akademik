import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import {
  sessionMiddleware,
  requireAuth,
  traffic,
  limit,
} from "./middleware/security.js";
import { authRoutes } from "./modules/auth/routes.js";
import { academicRoutes } from "./modules/academic/routes.js";
import { analyticsRoutes } from "./modules/analytics/routes.js";
import { importRoutes } from "./modules/imports/routes.js";
import { recordRoutes } from "./modules/student-records/routes.js";
import { errorHandler } from "./errors.js";
import { specification } from "./openapi.js";
import { analyticsCache } from "./modules/analytics/cache.js";
export function createApp(db, config) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use(
    helmet({
      referrerPolicy: { policy: "no-referrer" },
      strictTransportSecurity: config.production
        ? { maxAge: 31536000, includeSubDomains: false }
        : false,
      contentSecurityPolicy: {
        reportOnly: config.cspReportOnly,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            ...(config.supabaseUrl ? [new URL(config.supabaseUrl).origin] : []),
          ],
          connectSrc: ["'self'"],
          frameSrc: [
            "https://drive.google.com",
            ...(config.supabaseUrl ? [new URL(config.supabaseUrl).origin] : []),
          ],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          upgradeInsecureRequests: config.production ? [] : null,
        },
      },
    }),
  );
  app.get("/api/health", async (_req, res) => {
    await db.query("SELECT 1");
    res.set("Cache-Control", "no-store").json({ status: "ok" });
  });
  app.use(
    "/api",
    express.json({ limit: "256kb" }),
    sessionMiddleware(db, config),
  );
  app.get("/api/v1/auth/csrf", async (req, _res, next) => {
    await limit(db, `csrf:${req.ip}`, config.limits?.csrf ?? 300, 900);
    next();
  });
  app.use("/api/v1/auth", authRoutes(db, config));
  app.use("/api/v1", requireAuth, traffic(db, config));
  app.get("/api/v1/openapi.json", (_req, res) => res.json(specification));
  app.use("/api/v1/analytics", analyticsCache(db), analyticsRoutes(db));
  app.use("/api/v1/imports", importRoutes(db, config));
  app.use("/api/v1", academicRoutes(db), recordRoutes(db, config));
  app.use("/api", (_req, res) =>
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Endpoint tidak ditemukan." },
    }),
  );
  const frontend = fileURLToPath(
    new URL("../../frontend/dist/", import.meta.url),
  );
  app.use(express.static(frontend, { index: false }));
  app.get("/{*path}", (_req, res) => res.sendFile(`${frontend}/index.html`));
  app.use((err, req, res, next) => {
    if (err.status === 429 && !res.hasHeader("Retry-After"))
      res.set("Retry-After", "900");
    errorHandler(err, req, res, next);
  });
  return app;
}
