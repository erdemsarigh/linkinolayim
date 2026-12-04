import { html, raw } from "hono/html";
import {
  formatPrice,
  LANGUAGE_NAMES,
  type Lang,
  pickText,
  SOCIAL_LABELS,
  SOCIAL_NETWORKS,
} from "../../../shared/constants";
import { messages } from "../../../shared/i18n";
import { isSafeUrl } from "../lib/util";
import type { PageData, Product } from "../services/pages";
import { type Html, renderDocument } from "./layout";

export interface ProfileOptions {
  page: PageData;
  products: Product[];
  lang: Lang;
  baseUrl: string;
  /** Dashboard live preview: no tracking, links open in a new tab. */
  preview?: boolean;
}

export function trackingScripts(page: Pick<PageData, "metaPixelId" | "gaMeasurementId">): Html {
  const pixel = page.metaPixelId && /^\d{5,20}$/.test(page.metaPixelId) ? page.metaPixelId : null;
  const ga =
    page.gaMeasurementId && /^G-[A-Z0-9]{4,15}$/.test(page.gaMeasurementId)
      ? page.gaMeasurementId
      : null;
  return html`${
    pixel
      ? raw(
          `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');</script>`,
        )
      : ""
  }${
    ga
      ? raw(
          `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');</script>`,
        )
      : ""
  }`;
}

export function shareScript(copiedText: string): Html {
  return html`<script>
document.querySelectorAll("[data-share]").forEach(function(b){b.addEventListener("click",function(){
var u=b.getAttribute("data-share");
if(navigator.share){navigator.share({url:u}).catch(function(){});return}
navigator.clipboard&&navigator.clipboard.writeText(u).then(function(){b.textContent=${raw(JSON.stringify(copiedText))}});
})});
</script>`;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function productThumb(p: Pick<Product, "imageUrl" | "emoji">, alt: string): Html {
  return p.imageUrl && isSafeUrl(p.imageUrl)
    ? html`<img src="${p.imageUrl}" alt="${alt}" loading="lazy">`
    : html`${p.emoji || "🛍️"}`;
}

export function renderProfile(o: ProfileOptions): Html {
  const { page, lang, preview } = o;
  const t = messages(lang);
  const fallback = page.defaultLang;
  const name = pickText(page.displayName, lang, fallback) || `@${page.username}`;
  const bio = pickText(page.bio, lang, fallback);
  const pageUrl = `${o.baseUrl}/@${page.username}`;
  const target = preview ? html` target="_blank" rel="noopener"` : "";
  const href = (path: string) => `${o.baseUrl}${path}`;

  const langs =
    page.languages.length > 1
      ? html`<nav class="langs">${page.languages.map(
          (l) =>
            html`<a href="${preview ? "#" : `?lang=${l}`}" class="${l === lang ? "on" : ""}">${LANGUAGE_NAMES[l]}</a>`,
        )}</nav>`
      : "";

  const socials = SOCIAL_NETWORKS.filter((n) => {
    const url = page.socials[n];
    return url && isSafeUrl(url);
  });

  const blocks = page.blocks.map((b) => {
    const label = pickText(b.label, lang, fallback);
    if (b.type === "heading") return html`<h2 class="heading">${label}</h2>`;
    if (!b.url || !isSafeUrl(b.url)) return "";
    const url = preview ? b.url : href(`/go/${b.id}`);
    return html`<a class="btn" href="${url}"${target}>${label || b.url}</a>`;
  });

  const products =
    page.showProducts && o.products.length > 0
      ? html`<h2 class="heading">${t.products} · ${o.products.length}</h2>
<div class="products">${o.products.map((p) => {
          const pname = pickText(p.name, lang, fallback);
          return html`<a class="product" href="${href(`/@${page.username}/p/${p.id}${lang !== fallback ? `?lang=${lang}` : ""}`)}"${target}>
<div class="thumb">${productThumb(p, pname)}</div>
<span class="name">${pname}</span>
<span class="price">${formatPrice(p.priceCents, p.currency, lang)}</span>
</a>`;
        })}</div>`
      : "";

  const avatar =
    page.avatarUrl && isSafeUrl(page.avatarUrl)
      ? html`<img class="avatar" src="${page.avatarUrl}" alt="${name}">`
      : html`<div class="avatar">${initials(name)}</div>`;

  return renderDocument({
    title: `${name} (@${page.username})`,
    description: bio || undefined,
    lang,
    themeId: page.theme,
    image: page.avatarUrl,
    url: pageUrl,
    head: preview ? "" : trackingScripts(page),
    body: html`<button class="share" type="button" data-share="${pageUrl}">${t.share}</button>
<main class="wrap">
${langs}
${avatar}
<div class="center"><h1>${name}</h1>${bio ? html`<p class="bio muted">${bio}</p>` : ""}</div>
${
  socials.length
    ? html`<div class="socials">${socials.map(
        (n) =>
          html`<a href="${preview ? (page.socials[n] as string) : href(`/go/s/${page.userId}/${n}`)}"${target}>${SOCIAL_LABELS[n]}</a>`,
      )}</div>`
    : ""
}
${blocks}
${products}
<footer class="footer"><a href="${href("/")}"${target}>${t.poweredBy}</a></footer>
</main>
${preview ? "" : shareScript(t.copied)}`,
  });
}
