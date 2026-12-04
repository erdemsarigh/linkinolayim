import { html } from "hono/html";
import { formatPrice, type Lang } from "../../../shared/constants";
import { messages } from "../../../shared/i18n";
import { isSafeUrl } from "../lib/util";
import type { Order } from "../services/orders";
import type { PageData, Product } from "../services/pages";
import { type Html, renderDocument } from "./layout";

export function renderOrder(o: {
  order: Order;
  page: PageData | null;
  product: Product | null;
  lang: Lang;
  testMode: boolean;
}): Html {
  const { order, product, lang } = o;
  const t = messages(lang);
  const status =
    order.status === "paid"
      ? t.orderPaid
      : order.status === "cancelled"
        ? t.orderCancelled
        : t.orderPending;
  const delivery =
    order.status === "paid" && product && (product.deliveryUrl || product.deliveryNote)
      ? html`<div class="card"><strong>${t.delivery}</strong>
${product.deliveryNote ? html`<p class="desc">${product.deliveryNote}</p>` : ""}
${
  product.deliveryUrl && isSafeUrl(product.deliveryUrl)
    ? html`<a class="btn" href="${product.deliveryUrl}" rel="noopener">${t.openDelivery}</a>`
    : ""
}</div>`
      : "";
  return renderDocument({
    title: t.orderTitle,
    lang,
    themeId: o.page?.theme,
    head: html`<meta name="robots" content="noindex">`,
    body: html`<main class="wrap">
${o.page ? html`<a href="/@${o.page.username}" class="muted">← @${o.page.username}</a>` : ""}
<div class="card">
<strong>${t.orderTitle}</strong>
<div>${order.productName} · <span class="price">${formatPrice(order.amountCents, order.currency, lang)}</span></div>
<div class="muted" style="font-size:13px">${order.buyerEmail}</div>
<div class="note">${status}</div>
${o.testMode ? html`<div class="muted" style="font-size:12px">${t.testMode}</div>` : ""}
</div>
${delivery}
<footer class="footer"><a href="/">${t.poweredBy}</a></footer>
</main>`,
  });
}

export function renderNotFound(lang: Lang, username?: string): Html {
  const t = messages(lang);
  return renderDocument({
    title: t.notFound,
    lang,
    head: html`<meta name="robots" content="noindex">`,
    body: html`<main class="wrap center">
<h1>${t.notFound}</h1>
${
  username
    ? html`<p class="muted">@${username} — ${t.notFoundText}</p>
<a class="btn" href="/app/signup?u=${encodeURIComponent(username)}">${t.claim}</a>`
    : ""
}
<footer class="footer"><a href="/">linkinolayim</a></footer>
</main>`,
  });
}
