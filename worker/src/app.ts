import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { ZodError } from "zod";
import { createSql } from "./db";
import type { AppEnv } from "./env";
import { api } from "./routes/api";
import { publicRoutes } from "./routes/public";

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// Cross-site HTML forms can only send GET/POST, so DELETE needs no body check.
const MUTATING = new Set(["POST", "PUT", "PATCH"]);

export function createApp() {
  const app = new Hono<AppEnv>();

  // Strip query strings: order links carry an access token.
  app.use(
    "*",
    logger((line) => console.log(line.replace(/\?\S*/, ""))),
  );

  // Dashboard SPA (built into dist/client/app); unknown /app/* paths fall back to its index.html.
  app.get("/app", (c) => c.redirect("/app/"));
  app.get("/app/*", async (c) => {
    if (!c.env.ASSETS) return c.text("Dashboard build not found. Run `pnpm build:web`.", 404);
    const res = await c.env.ASSETS.fetch(c.req.raw);
    if (res.status !== 404) return res;
    return c.env.ASSETS.fetch(new URL("/app/", c.req.url));
  });

  // Session cookies are SameSite=Lax; requiring JSON also blocks cross-site form posts to the API.
  app.use("/api/*", async (c, next) => {
    const isWebhook = c.req.path === "/api/stripe/webhook";
    if (
      MUTATING.has(c.req.method) &&
      !isWebhook &&
      !c.req.header("Content-Type")?.startsWith("application/json")
    ) {
      throw new HTTPException(415, { message: "Content-Type must be application/json" });
    }
    await next();
  });

  app.get("/api/health", (c) => c.json({ ok: true }));

  app.use("*", async (c, next) => {
    const sql = createSql(c.env.DATABASE_URL);
    c.set("sql", sql);
    try {
      await next();
    } finally {
      const closing = sql.end({ timeout: 5 });
      try {
        c.executionCtx.waitUntil(closing);
      } catch {
        await closing;
      }
    }
  });

  app.route("/api", api);
  app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));
  app.route("/", publicRoutes);

  app.onError((err, c) => {
    const isApi = c.req.path.startsWith("/api/");
    if (err instanceof ZodError) {
      return c.json({ error: err.issues[0]?.message ?? "Geçersiz veri", issues: err.issues }, 400);
    }
    if (err instanceof HTTPException) {
      return isApi ? c.json({ error: err.message }, err.status) : c.text(err.message, err.status);
    }
    if (isUniqueViolation(err)) {
      return c.json({ error: "Bu kayıt zaten var" }, 409);
    }
    console.error(err);
    return isApi ? c.json({ error: "Sunucu hatası" }, 500) : c.text("Sunucu hatası", 500);
  });

  return app;
}
