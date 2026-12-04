import { Copy, Download, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { formatPrice, pickText, SOCIAL_LABELS } from "../../../shared/constants";
import { api, type Stats } from "../api";
import { useAuth } from "../auth";
import { Button, Card } from "../components/ui";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1 text-3xl font-bold">{value}</div>
    </div>
  );
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="text-sm text-gray-500">Henüz veri yok.</p>;
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.label} className="text-sm">
          <div className="flex justify-between gap-2">
            <span className="truncate">{r.label}</span>
            <span className="font-medium">{r.value}</span>
          </div>
          <div className="mt-1 h-2 rounded bg-gray-100">
            <div
              className="h-2 rounded bg-gray-900"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatsPage() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const pageUrl = `${location.origin}/@${user?.username}`;

  useEffect(() => {
    api<Stats>(`/stats?days=${days}`).then(setStats);
  }, [days]);
  useEffect(() => {
    QRCode.toDataURL(pageUrl, { width: 512, margin: 2 }).then(setQr);
  }, [pageUrl]);

  if (!stats) return <div className="text-gray-500">Yükleniyor…</div>;
  const maxDay = Math.max(1, ...stats.daily.map((d) => d.views));

  async function share() {
    if (navigator.share) await navigator.share({ url: pageUrl }).catch(() => {});
    else {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">İstatistikler</h1>
        <select
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          <option value={7}>Son 7 gün</option>
          <option value={30}>Son 30 gün</option>
          <option value={90}>Son 90 gün</option>
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Ziyaret" value={stats.totalViews.toLocaleString("tr-TR")} />
        <Stat label="Dokunma" value={stats.totalClicks.toLocaleString("tr-TR")} />
        <Stat
          label="Satış"
          value={
            stats.revenue.length
              ? stats.revenue.map((r) => formatPrice(r.amountCents, r.currency)).join(" · ")
              : "—"
          }
        />
      </div>
      <Card title="Günlük ziyaretler">
        <div className="flex h-40 items-end gap-[2px]">
          {stats.daily.map((d) => (
            <div
              key={d.day}
              title={`${d.day}: ${d.views} ziyaret, ${d.clicks} dokunma`}
              className="flex-1 rounded-t bg-gray-900/80 hover:bg-gray-900"
              style={{ height: `${Math.max(2, (d.views / maxDay) * 100)}%` }}
            />
          ))}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Butonlara dokunma">
          <Bars
            rows={stats.blocks.map((b) => ({
              label: pickText(b.label, "tr", "tr") || b.url || "—",
              value: b.clicks,
            }))}
          />
        </Card>
        <Card title="Ürünler (görüntülenme / satış)">
          <Bars
            rows={stats.products.map((p) => ({
              label: `${pickText(p.name, "tr", "tr")} · ${p.orders} satış`,
              value: p.views,
            }))}
          />
        </Card>
        <Card title="Sosyal bağlantılar">
          <Bars
            rows={stats.socials.map((s) => ({
              label: SOCIAL_LABELS[s.network] ?? s.network,
              value: s.clicks,
            }))}
          />
        </Card>
        <Card title="Nereden geldiler">
          <Bars rows={stats.referrers.map((r) => ({ label: r.host, value: r.views }))} />
        </Card>
      </div>
      <Card title="QR kodun ve paylaşım">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          {qr && <img src={qr} alt="QR kod" className="h-44 w-44 rounded-xl border" />}
          <div className="flex flex-col gap-3">
            <p className="text-sm text-gray-600">
              Kartvizitlere, etiketlere ve kutulara bas. Okutan herkes sayfana gelir.
            </p>
            <code className="rounded bg-gray-100 px-2 py-1 text-sm">{pageUrl}</code>
            <div className="flex flex-wrap gap-2">
              <a href={qr} download={`linkinolayim-${user?.username}.png`}>
                <Button variant="secondary">
                  <Download size={14} /> PNG indir
                </Button>
              </a>
              <Button
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(pageUrl);
                  setCopied(true);
                }}
              >
                <Copy size={14} /> {copied ? "Kopyalandı" : "Bağlantıyı kopyala"}
              </Button>
              <Button variant="secondary" onClick={share}>
                <Share2 size={14} /> Paylaş
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
