import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { DEFAULT_THEME_ID, LANGUAGES, type Lang } from "../../../shared/constants";
import type { AppEnv } from "../env";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  loginSchema,
  type PageInput,
  pageSchema,
  productSchema,
  signupSchema,
  usernameSchema,
} from "../lib/schemas";
import { endSession, requireUser, startSession } from "../lib/session";
import { verifyStripeSignature } from "../lib/stripe";
import { isSafeUrl, isUuid } from "../lib/util";
import { getStats } from "../services/events";
import { listOrders, markOrderPaid } from "../services/orders";
import { listActiveProducts, loadPage, type PageData, savePage } from "../services/pages";
import {
  createProduct,
  deleteProduct,
  listProducts,
  reorderProducts,
  updateProduct,
} from "../services/products";
import {
  changeUsername,
  nextUsernameChangeAt,
  UsernameChangeTooSoonError,
  usernameStatus,
} from "../services/users";
import { renderProfile } from "../views/profile";

export const api = new Hono<AppEnv>();

// Used to equalize login timing for unknown emails. Created lazily: Workers forbid
// random number generation outside a request.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => {
  dummyHash ??= hashPassword("linkinolayim-dummy-password");
  return dummyHash;
};

api.post("/auth/signup", async (c) => {
  const input = signupSchema.parse(await c.req.json());
  const status = await usernameStatus(c.var.sql, input.username);
  if (status !== "available") throw new HTTPException(409, { message: "Bu isim alınmış" });
  const [exists] = await c.var.sql`SELECT 1 FROM users WHERE email = ${input.email}`;
  if (exists) throw new HTTPException(409, { message: "Bu e-posta ile bir hesap var" });
  const passwordHash = await hashPassword(input.password);
  const user = await c.var.sql.begin(async (tx) => {
    const [row] = await tx<{ id: string }[]>`
      INSERT INTO users (email, password_hash, username)
      VALUES (${input.email}, ${passwordHash}, ${input.username})
      RETURNING id`;
    if (!row) throw new Error("user insert failed");
    await tx`
      INSERT INTO pages (user_id, display_name)
      VALUES (${row.id}, ${tx.json({ tr: input.username })})`;
    return row;
  });
  await startSession(c, user.id);
  return c.json({ user: { id: user.id, email: input.email, username: input.username } }, 201);
});

api.post("/auth/login", async (c) => {
  const input = loginSchema.parse(await c.req.json());
  const ip = c.req.header("CF-Connecting-IP") ?? "local";
  if (
    c.env.LOGIN_LIMITER &&
    !(await c.env.LOGIN_LIMITER.limit({ key: `${ip}:${input.email}` })).success
  ) {
    throw new HTTPException(429, { message: "Çok fazla deneme. Biraz sonra tekrar dene." });
  }
  const [user] = await c.var.sql<
    { id: string; email: string; username: string; passwordHash: string }[]
  >`SELECT id, email, username, password_hash FROM users WHERE email = ${input.email}`;
  const ok = await verifyPassword(input.password, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok) throw new HTTPException(401, { message: "E-posta veya şifre hatalı" });
  await startSession(c, user.id);
  return c.json({ user: { id: user.id, email: user.email, username: user.username } });
});

api.post("/auth/logout", async (c) => {
  await endSession(c);
  return c.json({ ok: true });
});

api.get("/username/check", async (c) => {
  const parsed = usernameSchema.safeParse(c.req.query("u") ?? "");
  if (!parsed.success) return c.json({ username: c.req.query("u"), status: "invalid" });
  return c.json({ username: parsed.data, status: await usernameStatus(c.var.sql, parsed.data) });
});

api.post("/stripe/webhook", async (c) => {
  const secret = c.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new HTTPException(404, { message: "Not found" });
  const payload = await c.req.text();
  if (!(await verifyStripeSignature(payload, c.req.header("Stripe-Signature"), secret))) {
    throw new HTTPException(400, { message: "Invalid signature" });
  }
  const event = JSON.parse(payload) as {
    type: string;
    data: { object: { payment_status?: string; metadata?: { order_id?: string } } };
  };
  const orderId = event.data.object.metadata?.order_id;
  if (
    (event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded") &&
    event.data.object.payment_status === "paid" &&
    orderId &&
    isUuid(orderId)
  ) {
    await markOrderPaid(c.var.sql, orderId);
  }
  return c.json({ received: true });
});

// Everything below requires a signed-in user.
api.use("/me", requireUser);
api.use("/account/*", requireUser);
api.use("/page", requireUser);
api.use("/preview", requireUser);
api.use("/products", requireUser);
api.use("/products/*", requireUser);
api.use("/stats", requireUser);
api.use("/orders", requireUser);

api.get("/me", async (c) => {
  const [row] = await c.var.sql<{ usernameChangedAt: Date | null }[]>`
    SELECT username_changed_at FROM users WHERE id = ${c.var.user.id}`;
  return c.json({
    user: c.var.user,
    nextUsernameChangeAt: nextUsernameChangeAt(row?.usernameChangedAt ?? null),
  });
});

api.put("/account/username", async (c) => {
  const { username } = z.object({ username: usernameSchema }).parse(await c.req.json());
  const status = await usernameStatus(c.var.sql, username, c.var.user.id);
  if (status !== "available") throw new HTTPException(409, { message: "Bu isim alınmış" });
  try {
    await changeUsername(c.var.sql, c.var.user.id, username);
  } catch (err) {
    if (err instanceof UsernameChangeTooSoonError) {
      return c.json(
        { error: "İsmini 14 günde bir değiştirebilirsin", nextChangeAt: err.nextChangeAt },
        429,
      );
    }
    throw err;
  }
  return c.json({ username });
});

api.get("/page", async (c) => {
  const page = await loadPage(c.var.sql, c.var.user.id);
  if (!page) throw new HTTPException(404, { message: "Sayfa bulunamadı" });
  return c.json(toPageInput(page));
});

api.put("/page", async (c) => {
  const input = pageSchema.parse(await c.req.json());
  await savePage(c.var.sql, c.var.user.id, input);
  const page = await loadPage(c.var.sql, c.var.user.id);
  return c.json(page ? toPageInput(page) : null);
});

api.post("/preview", async (c) => {
  const [stored, products] = await Promise.all([
    loadPage(c.var.sql, c.var.user.id),
    listActiveProducts(c.var.sql, c.var.user.id),
  ]);
  if (!stored) throw new HTTPException(404, { message: "Sayfa bulunamadı" });
  const body = (await c.req.json()) as { draft?: unknown; lang?: string };
  const page = { ...stored, ...coerceDraft(body.draft, stored) };
  const lang = page.languages.includes(body.lang as Lang) ? (body.lang as Lang) : page.defaultLang;
  const origin = new URL(c.req.url).origin;
  return c.html(renderProfile({ page, products, lang, baseUrl: origin, preview: true }));
});

api.get("/products", async (c) => c.json(await listProducts(c.var.sql, c.var.user.id)));

api.post("/products", async (c) => {
  const input = productSchema.parse(await c.req.json());
  return c.json(await createProduct(c.var.sql, c.var.user.id, input), 201);
});

api.post("/products/reorder", async (c) => {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(500) }).parse(await c.req.json());
  await reorderProducts(c.var.sql, c.var.user.id, ids);
  return c.json({ ok: true });
});

api.put("/products/:id", async (c) => {
  const id = c.req.param("id");
  if (!isUuid(id)) throw new HTTPException(404, { message: "Ürün bulunamadı" });
  const input = productSchema.parse(await c.req.json());
  const product = await updateProduct(c.var.sql, c.var.user.id, id, input);
  if (!product) throw new HTTPException(404, { message: "Ürün bulunamadı" });
  return c.json(product);
});

api.delete("/products/:id", async (c) => {
  const id = c.req.param("id");
  if (!isUuid(id) || !(await deleteProduct(c.var.sql, c.var.user.id, id))) {
    throw new HTTPException(404, { message: "Ürün bulunamadı" });
  }
  return c.json({ ok: true });
});

api.get("/stats", async (c) => {
  const days = z.coerce.number().int().min(1).max(90).catch(30).parse(c.req.query("days"));
  return c.json(await getStats(c.var.sql, c.var.user.id, days, c.env.PAYMENTS_MODE !== "stripe"));
});

api.get("/orders", async (c) => {
  const orders = await listOrders(c.var.sql, c.var.user.id);
  return c.json(orders.map(({ accessToken: _token, ...order }) => order));
});

function toPageInput(page: PageData): PageInput & { username: string; updatedAt: Date } {
  return {
    username: page.username,
    updatedAt: page.updatedAt,
    displayName: page.displayName,
    bio: page.bio,
    avatarUrl: page.avatarUrl,
    theme: page.theme,
    languages: page.languages,
    defaultLang: page.defaultLang,
    socials: page.socials,
    showProducts: page.showProducts,
    metaPixelId: page.metaPixelId,
    gaMeasurementId: page.gaMeasurementId,
    blocks: page.blocks.map((b) =>
      b.type === "link"
        ? { id: b.id, type: "link", label: b.label, url: b.url ?? "" }
        : { id: b.id, type: "heading", label: b.label },
    ),
  };
}

/** Best-effort conversion of an unsaved (possibly invalid) editor draft for the live preview. */
function coerceDraft(raw: unknown, stored: PageData): Partial<PageData> {
  const parsed = pageSchema.safeParse(raw);
  const d = (parsed.success ? parsed.data : raw) as Partial<PageInput> | undefined;
  if (!d || typeof d !== "object") return {};
  const text = (v: unknown) =>
    v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v).filter(
            ([k, s]) => (LANGUAGES as readonly string[]).includes(k) && typeof s === "string",
          ),
        )
      : {};
  const languages = Array.isArray(d.languages)
    ? d.languages.filter((l): l is Lang => (LANGUAGES as readonly string[]).includes(l))
    : stored.languages;
  const safe = (v: unknown) => (typeof v === "string" && isSafeUrl(v) ? v : null);
  return {
    displayName: text(d.displayName),
    bio: text(d.bio),
    avatarUrl: safe(d.avatarUrl),
    theme: typeof d.theme === "string" ? d.theme : DEFAULT_THEME_ID,
    languages: languages.length ? languages : stored.languages,
    defaultLang: languages.includes(d.defaultLang as Lang)
      ? (d.defaultLang as Lang)
      : stored.defaultLang,
    socials: Object.fromEntries(
      Object.entries(d.socials ?? {}).filter(([, v]) => safe(v)),
    ) as PageData["socials"],
    showProducts: d.showProducts !== false,
    blocks: (Array.isArray(d.blocks) ? d.blocks : []).slice(0, 40).map((b, i) => ({
      id: (b as { id?: string }).id ?? `draft-${i}`,
      type: b.type === "heading" ? "heading" : "link",
      label: text(b.label),
      url: b.type === "link" ? safe(b.url) : null,
    })),
  };
}
