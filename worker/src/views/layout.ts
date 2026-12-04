import { html, raw } from "hono/html";
import type { HtmlEscapedString } from "hono/utils/html";
import { getTheme, type Lang, RTL_LANGUAGES } from "../../../shared/constants";

export type Html = HtmlEscapedString | Promise<HtmlEscapedString>;

export interface DocumentOptions {
  title: string;
  description?: string;
  lang: Lang;
  themeId?: string;
  image?: string | null;
  url?: string;
  head?: Html | string;
  body: Html;
}

const BASE_CSS = `
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{min-height:100vh;background:var(--bg);background-attachment:fixed;color:var(--text);font-family:var(--font);-webkit-font-smoothing:antialiased}
a{color:inherit}
.wrap{max-width:560px;margin:0 auto;padding:32px 18px 48px;display:flex;flex-direction:column;gap:14px}
.center{text-align:center}
.muted{color:var(--muted)}
.avatar{width:96px;height:96px;border-radius:50%;object-fit:cover;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:700;background:var(--card)}
h1{font-size:22px;margin:6px 0 0}
.bio{white-space:pre-line;margin:0;line-height:1.5}
.langs{display:flex;gap:6px;justify-content:center}
.langs a{font-size:12px;text-decoration:none;padding:4px 10px;border-radius:999px;border:1px solid var(--button-border);opacity:.7}
.langs a.on{opacity:1;font-weight:600}
.socials{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.socials a{font-size:13px;text-decoration:none;padding:6px 12px;border-radius:999px;background:var(--card)}
.heading{font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:14px 0 0;color:var(--muted);text-align:center}
.btn{display:block;width:100%;text-align:center;text-decoration:none;padding:16px 18px;border-radius:var(--radius);background:var(--button-bg);color:var(--button-text);border:2px solid var(--button-border);font-weight:600;font-size:15px;cursor:pointer;font-family:inherit;transition:transform .08s}
.btn:active{transform:scale(.98)}
.products{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.product{display:flex;flex-direction:column;gap:6px;text-decoration:none;padding:12px;border-radius:min(var(--radius),20px);background:var(--card);min-height:100%}
.product .thumb{aspect-ratio:1;border-radius:min(calc(var(--radius) / 2),12px);display:flex;align-items:center;justify-content:center;font-size:40px;background:rgba(127,127,127,.12);overflow:hidden}
.product .thumb img{width:100%;height:100%;object-fit:cover}
.product .name{font-weight:600;font-size:14px}
.price{font-weight:700}
.footer{margin-top:24px;text-align:center;font-size:12px}
.footer a{color:var(--muted);text-decoration:none}
.share{position:fixed;top:14px;inset-inline-end:14px;border:none;background:var(--card);color:var(--text);border-radius:999px;padding:8px 14px;font-size:13px;cursor:pointer}
.card{background:var(--card);border-radius:min(var(--radius),20px);padding:18px;display:flex;flex-direction:column;gap:12px}
.hero{aspect-ratio:1;border-radius:min(var(--radius),20px);display:flex;align-items:center;justify-content:center;font-size:96px;background:var(--card);overflow:hidden}
.hero img{width:100%;height:100%;object-fit:cover}
label{font-size:13px;display:flex;flex-direction:column;gap:6px}
input{font:inherit;padding:12px;border-radius:10px;border:1px solid rgba(127,127,127,.4);background:rgba(255,255,255,.9);color:#111}
.note{font-size:13px;padding:10px 12px;border-radius:10px;background:rgba(250,204,21,.18)}
.desc{white-space:pre-line;line-height:1.55;margin:0}
`;

export function themeStyle(themeId: string | undefined): string {
  const t = getTheme(themeId);
  return `:root{--bg:${t.bg};--text:${t.text};--muted:${t.muted};--button-bg:${t.buttonBg};--button-text:${t.buttonText};--button-border:${t.buttonBorder};--card:${t.card};--radius:${t.radius};--font:${t.font}}`;
}

export function renderDocument(o: DocumentOptions): Html {
  const dir = RTL_LANGUAGES.includes(o.lang) ? "rtl" : "ltr";
  return html`<!doctype html>
<html lang="${o.lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${o.title}</title>
${o.description ? html`<meta name="description" content="${o.description}">` : ""}
<meta property="og:title" content="${o.title}">
${o.description ? html`<meta property="og:description" content="${o.description}">` : ""}
${o.image ? html`<meta property="og:image" content="${o.image}">` : ""}
${o.url ? html`<meta property="og:url" content="${o.url}"><link rel="canonical" href="${o.url}">` : ""}
<style>${raw(themeStyle(o.themeId))}${raw(BASE_CSS)}</style>
${o.head ?? ""}
</head>
<body>${o.body}</body>
</html>`;
}
