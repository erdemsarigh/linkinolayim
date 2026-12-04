# linkinolayim

Link-in-bio + satış sayfası platformu. Her kullanıcı `linkinolayim.com/@kullaniciadi` adresinde; bağlantılarını, sosyal hesaplarını ve sattığı ürün/hizmetleri tek sayfada toplar.

- **Altyapı:** Cloudflare Workers (Hono, SSR) + Neon Postgres (`postgres` istemcisi, `prepare: false`)
- **Panel:** React 19 + Vite + Tailwind 4, `/app/*` altında Workers Static Assets ile sunulur
- **Ödeme:** `PAYMENTS_MODE=test` (ödeme simülasyonu) veya `stripe` (Stripe Checkout + webhook)

## Özellikler

- 10 tema, 12 buton + 6 başlık, 7 sosyal ağ (Instagram, TikTok, YouTube, LinkedIn, X, WhatsApp, web sitesi)
- 4 dil (Türkçe, İngilizce, İspanyolca, Arapça/RTL); ziyaretçinin diline göre içerik
- Fiziksel ürün, dijital ürün ve hizmet satışı; ödeme sonrası teslimat bağlantısı/notu
- İstatistikler: ziyaret, buton/sosyal tıklama, ürün görüntüleme, referrer, gelir (bot trafiği hariç)
- Meta Pixel ve Google Analytics, QR kod ve paylaşım
- Kullanıcı adı 14 günde bir değişebilir; eski ad 14 gün korunur ve yeni adrese geçici (302) yönlendirme yapar
- Panelde kaydetmeden canlı telefon önizlemesi

## Geliştirme

Gerekenler: Node 22 (`.nvmrc`), pnpm, Postgres (yerelde) veya bir Neon veritabanı.

```bash
pnpm install
cp .dev.vars.example .dev.vars        # DATABASE_URL'i düzenle
DATABASE_URL=postgres://... pnpm db:migrate
pnpm dev                              # worker :8787, panel :5173 (Vite, /app/)
```

Yalnızca worker (panel derlenmiş halde, `/app/` dahil): `pnpm build:web && pnpm dev:worker` → http://localhost:8787

### Kontroller

```bash
pnpm lint
pnpm typecheck
pnpm test        # TEST_DATABASE_URL (varsayılan postgres://postgres:postgres@localhost:5432/linkinolayim_test)
pnpm build
```

Testler `_test` ile biten veritabanını her çalıştırmada silip yeniden oluşturur.

## Yayına alma (Cloudflare + Neon)

1. Neon'da proje oluştur, **pooled** bağlantı adresini al.
2. `DATABASE_URL=<neon-url> pnpm db:migrate`
3. `npx wrangler secret put DATABASE_URL`
4. Gerçek ödeme için `wrangler.toml` içinde `PAYMENTS_MODE = "stripe"` yap ve:
   - `npx wrangler secret put STRIPE_SECRET_KEY`
   - Stripe panelinde `https://<alan-adı>/api/stripe/webhook` adresine `checkout.session.completed` ve `checkout.session.async_payment_succeeded` webhook'larını ekle
   - `npx wrangler secret put STRIPE_WEBHOOK_SECRET`
5. `pnpm deploy`

## Yapı

```
worker/src/
  app.ts            Hono uygulaması, hata yönetimi, /app/* SPA fallback
  routes/api.ts     JSON API (auth, sayfa, ürün, istatistik, sipariş, Stripe webhook)
  routes/public.ts  Landing, /@kullanici, ürün, checkout, sipariş, /go/* tıklama takibi
  views/            SSR HTML şablonları
  services/         Veritabanı işlemleri
shared/             Worker ve panelin ortak sabitleri (temalar, diller, i18n)
web/src/            Panel (React)
migrations/         SQL migration dosyaları
```
