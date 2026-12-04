import { html } from "hono/html";
import { formatPrice, type Lang, pickText } from "../../../shared/constants";
import { messages } from "../../../shared/i18n";
import type { PageData, Product } from "../services/pages";
import { type Html, renderDocument } from "./layout";
import { productThumb, shareScript, trackingScripts } from "./profile";

export function renderProduct(o: {
  page: PageData;
  product: Product;
  lang: Lang;
  baseUrl: string;
  testMode: boolean;
  error?: string;
}): Html {
  const { page, product, lang } = o;
  const t = messages(lang);
  const fallback = page.defaultLang;
  const name = pickText(product.name, lang, fallback);
  const description = pickText(product.description, lang, fallback);
  const seller = pickText(page.displayName, lang, fallback) || `@${page.username}`;
  const langQuery = lang !== fallback ? `?lang=${lang}` : "";
  const url = `${o.baseUrl}/@${page.username}/p/${product.id}`;
  return renderDocument({
    title: `${name} · ${seller}`,
    description: description || undefined,
    lang,
    themeId: page.theme,
    image: product.imageUrl,
    url,
    head: trackingScripts(page),
    body: html`<button class="share" type="button" data-share="${url}">${t.share}</button>
<main class="wrap">
<a href="/@${page.username}${langQuery}" class="muted">← ${seller}</a>
<div class="hero">${productThumb(product, name)}</div>
<div>
<span class="muted" style="font-size:13px">${t[product.type]}</span>
<h1>${name}</h1>
<p class="price" style="font-size:22px;margin:6px 0 0">${formatPrice(product.priceCents, product.currency, lang)}</p>
</div>
${description ? html`<p class="desc">${description}</p>` : ""}
<form class="card" method="post" action="/@${page.username}/p/${product.id}/checkout${langQuery}">
<strong>${t.checkout}</strong>
${o.error ? html`<div class="note">${o.error}</div>` : ""}
<label>${t.email}<input type="email" name="email" required maxlength="254" autocomplete="email"><span class="muted">${t.emailHint}</span></label>
<label>${t.name}<input type="text" name="name" maxlength="120" autocomplete="name"></label>
${o.testMode ? html`<div class="note">${t.testMode}</div>` : ""}
<button class="btn" type="submit">${t.buy} · ${formatPrice(product.priceCents, product.currency, lang)}</button>
</form>
<footer class="footer"><a href="/">${t.poweredBy}</a></footer>
</main>
${shareScript(t.copied)}`,
  });
}
