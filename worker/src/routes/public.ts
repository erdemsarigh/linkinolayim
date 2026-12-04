import { type Context, Hono } from "hono";
import { pickText, SOCIAL_NETWORKS } from "../../../shared/constants";
import { messages, resolveLang } from "../../../shared/i18n";
import type { AppEnv } from "../env";
import { checkoutSchema } from "../lib/schemas";
import { createCheckoutSession, retrieveCheckoutSession } from "../lib/stripe";
import { defer, isBot, isSafeUrl, isUuid, referrerHost, sha256Hex } from "../lib/util";
import { trackEvent } from "../services/events";
import { createOrder, getOrder, markOrderPaid, setStripeSession } from "../services/orders";
import { findPageByUsername, listActiveProducts, loadPage, type PageData } from "../services/pages";
import { getProduct } from "../services/products";
import { renderLanding } from "../views/landing";
import { renderNotFound, renderOrder } from "../views/order";
import { renderProduct } from "../views/product";
import { renderProfile } from "../views/profile";

export const publicRoutes = new Hono<AppEnv>();

const HANDLE = ":handle{@[a-z0-9._]{3,30}}";

function visitorLang(c: Context<AppEnv>, page: PageData) {
  return resolveLang(
    page.languages,
    page.defaultLang,
    c.req.query("lang"),
    c.req.header("Accept-Language"),
  );
}

function shouldTrack(c: Context<AppEnv>): boolean {
  return !isBot(c.req.header("User-Agent")) && c.req.header("Purpose") !== "prefetch";
}

publicRoutes.get("/", (c) => c.html(renderLanding()));

publicRoutes.get(`/${HANDLE}`, async (c) => {
  const username = c.req.param("handle").slice(1).toLowerCase();
  const found = await findPageByUsername(c.var.sql, username);
  if (!found) return c.html(renderNotFound("tr", username), 404);
  if ("redirectTo" in found) return c.redirect(`/@${found.redirectTo}`, 302);
  const { page } = found;
  const lang = visitorLang(c, page);
  const products = page.showProducts ? await listActiveProducts(c.var.sql, page.userId) : [];
  const version = products.reduce(
    (v, p) => `${v}|${p.id}:${(p as { updatedAt?: Date }).updatedAt?.valueOf() ?? ""}`,
    `${page.updatedAt.valueOf()}|${lang}`,
  );
  const etag = `W/"${(await sha256Hex(version)).slice(0, 24)}"`;
  if (shouldTrack(c)) {
    await defer(
      c,
      trackEvent(c.var.sql, {
        userId: page.userId,
        kind: "view",
        lang,
        referrerHost: referrerHost(c.req.header("Referer")),
      }),
    );
  }
  // Instagram's in-app browser re-validates on every visit, so edits show up immediately.
  c.header("Cache-Control", "no-cache");
  c.header("ETag", etag);
  c.header("Vary", "Accept-Language");
  if (c.req.header("If-None-Match") === etag) return c.body(null, 304);
  return c.html(renderProfile({ page, products, lang, baseUrl: new URL(c.req.url).origin }));
});

async function loadProductPage(c: Context<AppEnv>) {
  const username = c.req.param("handle")?.slice(1).toLowerCase() ?? "";
  const productId = c.req.param("productId") ?? "";
  if (!isUuid(productId)) return null;
  const found = await findPageByUsername(c.var.sql, username);
  if (!found || "redirectTo" in found) return found;
  const product = await getProduct(c.var.sql, found.page.userId, productId);
  if (!product?.isActive) return null;
  return { page: found.page, product };
}

publicRoutes.get(`/${HANDLE}/p/:productId`, async (c) => {
  const found = await loadProductPage(c);
  if (!found) return c.html(renderNotFound("tr"), 404);
  if ("redirectTo" in found) {
    return c.redirect(`/@${found.redirectTo}/p/${c.req.param("productId")}`, 302);
  }
  const lang = visitorLang(c, found.page);
  if (shouldTrack(c)) {
    await defer(
      c,
      trackEvent(c.var.sql, {
        userId: found.page.userId,
        kind: "product_view",
        productId: found.product.id,
        lang,
        referrerHost: referrerHost(c.req.header("Referer")),
      }),
    );
  }
  c.header("Cache-Control", "no-cache");
  return c.html(
    renderProduct({
      ...found,
      lang,
      baseUrl: new URL(c.req.url).origin,
      testMode: c.env.PAYMENTS_MODE !== "stripe",
    }),
  );
});

publicRoutes.post(`/${HANDLE}/p/:productId/checkout`, async (c) => {
  const found = await loadProductPage(c);
  if (!found || "redirectTo" in found) return c.html(renderNotFound("tr"), 404);
  const { page, product } = found;
  const lang = visitorLang(c, page);
  const origin = new URL(c.req.url).origin;
  const parsed = checkoutSchema.safeParse(await c.req.parseBody());
  const testMode = c.env.PAYMENTS_MODE !== "stripe";
  if (!parsed.success) {
    return c.html(
      renderProduct({
        page,
        product,
        lang,
        baseUrl: origin,
        testMode,
        error: messages(lang).emailHint,
      }),
      400,
    );
  }
  const order = await createOrder(c.var.sql, {
    sellerId: page.userId,
    productId: product.id,
    productName: pickText(product.name, page.defaultLang, page.defaultLang),
    amountCents: product.priceCents,
    currency: product.currency,
    buyerEmail: parsed.data.email,
    buyerName: parsed.data.name || null,
    deliveryUrl: product.deliveryUrl,
    deliveryNote: product.deliveryNote,
    testMode,
  });
  const orderUrl = `${origin}/order/${order.id}?t=${order.accessToken}&lang=${lang}`;
  if (testMode) {
    await markOrderPaid(c.var.sql, order.id);
    return c.redirect(orderUrl, 303);
  }
  if (!c.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not configured");
  const session = await createCheckoutSession(c.env.STRIPE_SECRET_KEY, {
    orderId: order.id,
    productName: pickText(product.name, lang, page.defaultLang),
    amountCents: product.priceCents,
    currency: product.currency,
    email: order.buyerEmail,
    successUrl: orderUrl,
    cancelUrl: `${origin}/@${page.username}/p/${product.id}?lang=${lang}`,
  });
  await setStripeSession(c.var.sql, order.id, session.id);
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return c.redirect(session.url, 303);
});

publicRoutes.get("/order/:id", async (c) => {
  const id = c.req.param("id");
  let order = isUuid(id) ? await getOrder(c.var.sql, id) : null;
  if (!order || order.accessToken !== c.req.query("t")) return c.html(renderNotFound("tr"), 404);
  // Confirms the payment on return from Stripe even if the webhook has not arrived yet.
  if (order.status === "pending" && order.stripeSessionId && c.env.STRIPE_SECRET_KEY) {
    const session = await retrieveCheckoutSession(c.env.STRIPE_SECRET_KEY, order.stripeSessionId);
    if (session.payment_status === "paid") {
      await markOrderPaid(c.var.sql, order.id);
      order = (await getOrder(c.var.sql, order.id)) ?? order;
    }
  }
  const [page, product] = await Promise.all([
    loadPage(c.var.sql, order.sellerId),
    order.productId ? getProduct(c.var.sql, order.sellerId, order.productId) : null,
  ]);
  const lang = page ? visitorLang(c, page) : "tr";
  c.header("Cache-Control", "no-store");
  return c.html(renderOrder({ order, page, product, lang }));
});

publicRoutes.get("/go/:blockId", async (c) => {
  const id = c.req.param("blockId");
  const [block] = isUuid(id)
    ? await c.var.sql<{ userId: string; url: string | null }[]>`
        SELECT user_id, url FROM blocks WHERE id = ${id} AND type = 'link'`
    : [];
  if (!block?.url || !isSafeUrl(block.url)) return c.html(renderNotFound("tr"), 404);
  if (shouldTrack(c)) {
    await defer(c, trackEvent(c.var.sql, { userId: block.userId, kind: "click", blockId: id }));
  }
  return c.redirect(block.url, 302);
});

publicRoutes.get("/go/s/:userId/:network", async (c) => {
  const { userId, network } = c.req.param();
  if (!isUuid(userId) || !(SOCIAL_NETWORKS as readonly string[]).includes(network)) {
    return c.html(renderNotFound("tr"), 404);
  }
  const [row] = await c.var.sql<{ url: string | null }[]>`
    SELECT socials ->> ${network} AS url FROM pages WHERE user_id = ${userId}`;
  if (!row?.url || !isSafeUrl(row.url)) return c.html(renderNotFound("tr"), 404);
  if (shouldTrack(c)) {
    await defer(c, trackEvent(c.var.sql, { userId, kind: "social", social: network }));
  }
  return c.redirect(row.url, 302);
});
