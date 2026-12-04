import { html, raw } from "hono/html";
import { MAX_BUTTONS, MAX_HEADINGS, THEMES } from "../../../shared/constants";
import { type Html, renderDocument } from "./layout";

const LANDING_CSS = `
.l{max-width:1080px;margin:0 auto;padding:24px 20px 64px}
.nav{display:flex;justify-content:space-between;align-items:center}
.logo{font-weight:800;font-size:20px;text-decoration:none}
.nav a.in{font-size:14px;text-decoration:none;margin-inline-start:16px}
.heroL{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;padding:56px 0}
@media(max-width:820px){.heroL{grid-template-columns:1fr}.phone{display:none}}
.heroL h1{font-size:44px;line-height:1.08;margin:0 0 16px;letter-spacing:-.02em}
.heroL p{font-size:18px;line-height:1.55;color:#4b5563;margin:0 0 24px}
.claim{display:flex;align-items:center;border:2px solid #111827;border-radius:14px;overflow:hidden;background:#fff;max-width:480px}
.claim span{padding:0 4px 0 14px;color:#6b7280;white-space:nowrap}
.claim input{border:none;flex:1;min-width:0;padding:16px 4px;font-size:16px;outline:none;background:transparent}
.claim button{border:none;background:#111827;color:#fff;font-weight:600;padding:16px 20px;font-size:15px;cursor:pointer}
.small{font-size:13px;color:#6b7280;margin-top:10px}
.phone{border:10px solid #111827;border-radius:40px;padding:28px 18px;background:#f5efe6;color:#3d2c1e;font-family:Georgia,serif;display:flex;flex-direction:column;gap:10px;max-width:320px;justify-self:center;width:100%}
.phone .b{background:#fffaf3;border:2px solid #d9c7b2;border-radius:18px;padding:13px;text-align:center;font-weight:600}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:24px}
.f{background:#f9fafb;border-radius:16px;padding:20px}
.f h3{margin:0 0 6px;font-size:17px}.f p{margin:0;color:#4b5563;line-height:1.5;font-size:15px}
section{padding:40px 0}
section h2{font-size:30px;margin:0;letter-spacing:-.01em}
.themes{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.themes div{width:64px;height:64px;border-radius:14px;border:1px solid #e5e7eb}
details{border-bottom:1px solid #e5e7eb;padding:16px 0}summary{font-weight:600;cursor:pointer}
details p{color:#4b5563;line-height:1.55}
`;

const FAQ: [string, string][] = [
  [
    "Gerçekten ücretsiz mi?",
    "Evet. linkinolayim.com/@adin sayfan, butonların, sosyal bağlantıların, temaların ve istatistiklerin ücretsiz hesapla gelir.",
  ],
  [
    "İsmimi sonradan değiştirebilir miyim?",
    "Evet, 14 günde bir. Eski ismin 14 gün boyunca sana ayrılır ve yeni adresine yönlenir; istersen geri dönebilirsin.",
  ],
  [
    "Sayfama neler koyabilirim?",
    `En fazla ${MAX_HEADINGS} başlık altında ${MAX_BUTTONS} buton; Instagram, TikTok, YouTube, LinkedIn, X, WhatsApp ve web sitesi bağlantıları ve sattığın tüm ürünler.`,
  ],
  [
    "Instagram son değişikliklerimi gösterir mi?",
    "Evet. Sayfan her açılışta değişiklik olup olmadığını kontrol eder ve yeni hâlini gösterir.",
  ],
  [
    "Hangi diller destekleniyor?",
    "Türkçe, İngilizce, İspanyolca ve Arapça. Sayfanın dillerini sen seçersin, ziyaretçi kendi dilini görür.",
  ],
];

export function renderLanding(): Html {
  const claimForm = html`<form class="claim" method="get" action="/app/signup">
<span>linkinolayim.com/@</span><input name="u" placeholder="adin" pattern="[a-z0-9._]{3,30}" required autocapitalize="none" autocomplete="off">
<button type="submit">İsmimi al</button>
</form>
<div class="small">Ücretsiz hesap · Kart gerekmez</div>`;
  return renderDocument({
    title: "linkinolayim · Ücretsiz link in bio sayfan: linkinolayim.com/@adin",
    description:
      "Tüm bağlantıların, ürünlerin ve ödeme alma yolun tek bir ücretsiz sayfada. Bio'na koy, her takipçin satın almaya bir dokunuş uzakta olsun.",
    lang: "tr",
    themeId: "classic",
    head: html`<style>${raw(LANDING_CSS)}</style>`,
    body: html`<div class="l">
<header class="nav"><a class="logo" href="/">linkinolayim</a><nav><a class="in" href="/app/login">Giriş yap</a><a class="in" href="/app/signup"><strong>Kayıt ol</strong></a></nav></header>
<div class="heroL">
<div>
<div class="small" style="margin:0 0 12px">🔗 Link in bio</div>
<h1>Instagram'ın sadece bir profil değil. Bir mağaza.</h1>
<p>linkinolayim, linkinolayim.com/@adin adresinde tek bir ücretsiz sayfa: tüm bağlantıların, ürünlerin ve ödeme alma yolun. Bio'na koy, her takipçin satın almaya bir dokunuş uzakta olsun.</p>
${claimForm}
</div>
<div class="phone">
<div style="width:72px;height:72px;border-radius:50%;background:#ede3d4;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:30px">🏺</div>
<div style="text-align:center"><strong>Maya Seramik</strong><div style="font-size:13px;color:#8a7260">Küçük partilerle el yapımı</div></div>
<div class="b">Mavi kupa seti · ₺1.450</div><div class="b">Ücretsiz sır rehberi</div><div class="b">Çömlek atölyesine kayıt ol</div>
<div style="text-align:center;font-size:12px;color:#8a7260">Ürünler ve hizmetler (6) →</div>
</div>
</div>
<section><h2>Takipçiler bir bağlantı listesinden alışveriş yapmaz.</h2>
<div class="grid3">
<div class="f"><h3>Tek sayfada satış</h3><p>Ürünlerin isminin hemen altında. Takipçi seçer, kartla öder, dosya, bağlantı veya kod anında teslim edilir.</p></div>
<div class="f"><h3>Ne işe yaradığını gör</h3><p>Son 30 günün ziyaretleri, her butona dokunma sayısı, hangi siteden gelindiği. Meta Pixel ve Google Analytics desteği.</p></div>
<div class="f"><h3>QR kod ve paylaşım</h3><p>Kartvizit, etiket ve kutulara basmak için QR kodun hazır. Paylaş butonuyla tek dokunuşta bağlantın kopyalanır.</p></div>
<div class="f"><h3>4 dil</h3><p>Sayfan, butonların ve ürünlerin Türkçe, İngilizce, İspanyolca ve Arapça. Ziyaretçi kendi dilini görür.</p></div>
<div class="f"><h3>${THEMES.length} tema</h3><p>Temanı seç, butonlarını ve sosyal bağlantılarını ekle. Telefon önizlemesi takipçilerinin göreceğini birebir gösterir.</p></div>
<div class="f"><h3>Her zaman güncel</h3><p>Sayfanı değiştir, Instagram'dan geri gelen takipçilerin yeni hâlini görsün.</p></div>
</div></section>
<section><h2>${THEMES.length} tema, bir dakikada sayfan hazır.</h2>
<div class="themes">${THEMES.map((t) => html`<div title="${t.name}" style="background:${raw(t.bg)}"></div>`)}</div>
</section>
<section><h2>Sorular</h2>
${FAQ.map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}
</section>
<section style="text-align:center"><h2 style="margin-bottom:20px">Takipçilerin seni zaten buldu. Onlara alışveriş yapacakları bir yer ver.</h2>
<div style="display:flex;justify-content:center"><div>${claimForm}</div></div>
</section>
<footer class="small" style="text-align:center">© ${new Date().getFullYear()} linkinolayim</footer>
</div>`,
  });
}
