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
}): Html {
  const { order, product, lang } = o;
  const t = messages(lang);
  const status =
    order.status === "paid"
      ? t.orderPaid
      : order.status === "cancelled"
        ? t.orderCancelled
        : t.orderPending;
  // Current product details win so sellers can fix links; the order keeps a copy for deleted products.
  const deliveryUrl = product ? product.deliveryUrl : order.deliveryUrl;
  const deliveryNote = product ? product.deliveryNote : order.deliveryNote;
  const delivery =
    order.status === "paid" && (deliveryUrl || deliveryNote)
      ? html`<div class="card"><strong>${t.delivery}</strong>
${deliveryNote ? html`<p class="desc">${deliveryNote}</p>` : ""}
${
  deliveryUrl && isSafeUrl(deliveryUrl)
    ? html`<a class="btn" href="${deliveryUrl}" rel="noopener">${t.openDelivery}</a>`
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
${order.testMode ? html`<div class="muted" style="font-size:12px">${t.testMode}</div>` : ""}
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
