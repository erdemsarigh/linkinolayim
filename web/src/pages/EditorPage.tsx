import clsx from "clsx";
import { ArrowDown, ArrowUp, ExternalLink, Heading, Link2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  LANGUAGE_NAMES,
  LANGUAGES,
  type Lang,
  MAX_BUTTONS,
  MAX_HEADINGS,
  SOCIAL_LABELS,
  SOCIAL_NETWORKS,
  THEMES,
} from "../../../shared/constants";
import { api, type Block, type PageDraft } from "../api";
import { LangTabs } from "../components/LangTabs";
import { Button, Card, ErrorText, Field, Input, Textarea, Toggle } from "../components/ui";

const SOCIAL_PLACEHOLDERS: Record<string, string> = {
  instagram: "https://instagram.com/kullanici",
  tiktok: "https://tiktok.com/@kullanici",
  youtube: "https://youtube.com/@kanal",
  linkedin: "https://linkedin.com/in/kullanici",
  x: "https://x.com/kullanici",
  whatsapp: "https://wa.me/905xxxxxxxxx",
  website: "https://ornek.com",
};

export function EditorPage() {
  const [draft, setDraft] = useState<PageDraft | null>(null);
  const [saved, setSaved] = useState("");
  const [lang, setLang] = useState<Lang>("tr");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const previewSeq = useRef(0);

  useEffect(() => {
    api<PageDraft>("/page").then((p) => {
      setDraft(p);
      setSaved(JSON.stringify(p));
      setLang(p.defaultLang);
    });
  }, []);

  useEffect(() => {
    if (!draft) return;
    const seq = ++previewSeq.current;
    const timer = setTimeout(async () => {
      try {
        const html = await api<string>("/preview", { json: { draft, lang } });
        if (seq === previewSeq.current) setPreview(html);
      } catch {
        // Keep the last good preview while the draft is being edited.
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [draft, lang]);

  if (!draft) return <div className="text-gray-500">Yükleniyor…</div>;
  const dirty = JSON.stringify(draft) !== saved;
  const links = draft.blocks.filter((b) => b.type === "link").length;
  const headings = draft.blocks.length - links;

  const update = (patch: Partial<PageDraft>) => setDraft({ ...draft, ...patch });
  const setText = (key: "displayName" | "bio", value: string) =>
    update({ [key]: { ...draft[key], [lang]: value } });
  const setBlock = (i: number, block: Block) =>
    update({ blocks: draft.blocks.map((b, j) => (j === i ? block : b)) });
  const moveBlock = (i: number, delta: number) => {
    const blocks = [...draft.blocks];
    const [b] = blocks.splice(i, 1);
    if (!b) return;
    blocks.splice(i + delta, 0, b);
    update({ blocks });
  };
  const toggleLanguage = (l: Lang) => {
    const languages = draft.languages.includes(l)
      ? draft.languages.filter((x) => x !== l)
      : LANGUAGES.filter((x) => x === l || draft.languages.includes(x));
    if (languages.length === 0) return;
    const defaultLang = languages.includes(draft.defaultLang)
      ? draft.defaultLang
      : (languages[0] as Lang);
    update({ languages, defaultLang });
    if (!languages.includes(lang)) setLang(defaultLang);
  };

  async function save() {
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      const { username: _u, ...body } = draft;
      const page = await api<PageDraft>("/page", { method: "PUT", json: body });
      setDraft(page);
      setSaved(JSON.stringify(page));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Sayfam</h1>
            <a
              href={`/@${draft.username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-gray-600 hover:underline"
            >
              {location.host}/@{draft.username} <ExternalLink size={12} />
            </a>
          </div>
          <div className="flex items-center gap-3">
            <LangTabs languages={draft.languages} value={lang} onChange={setLang} />
            <Button onClick={save} disabled={busy || !dirty}>
              {dirty ? "Kaydet" : "Kaydedildi"}
            </Button>
          </div>
        </div>
        <ErrorText>{error}</ErrorText>

        <Card title="Profil">
          <Field label={`Görünen ad (${LANGUAGE_NAMES[lang]})`}>
            <Input
              maxLength={60}
              value={draft.displayName[lang] ?? ""}
              onChange={(e) => setText("displayName", e.target.value)}
            />
          </Field>
          <Field label={`Kısa açıklama (${LANGUAGE_NAMES[lang]})`}>
            <Textarea
              rows={3}
              maxLength={300}
              value={draft.bio[lang] ?? ""}
              onChange={(e) => setText("bio", e.target.value)}
            />
          </Field>
          <Field label="Profil fotoğrafı bağlantısı" hint="https:// ile başlayan bir görsel adresi">
            <Input
              value={draft.avatarUrl ?? ""}
              placeholder="https://…"
              onChange={(e) => update({ avatarUrl: e.target.value || null })}
            />
          </Field>
        </Card>

        <Card title={`Tema · ${THEMES.length}`}>
          <div className="grid grid-cols-5 gap-3">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => update({ theme: t.id })}
                className={clsx(
                  "flex flex-col items-center gap-1 text-xs",
                  draft.theme === t.id && "font-semibold",
                )}
              >
                <span
                  className={clsx(
                    "flex h-16 w-full items-center justify-center rounded-xl border-2",
                    draft.theme === t.id ? "border-gray-900" : "border-transparent",
                  )}
                  style={{ background: t.bg }}
                >
                  <span
                    className="h-3 w-3/5"
                    style={{
                      background: t.buttonBg,
                      border: `1px solid ${t.buttonBorder}`,
                      borderRadius: t.radius,
                    }}
                  />
                </span>
                {t.name}
              </button>
            ))}
          </div>
        </Card>

        <Card
          title="Butonlar ve başlıklar"
          actions={
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={links >= MAX_BUTTONS}
                onClick={() =>
                  update({
                    blocks: [...draft.blocks, { type: "link", label: {}, url: "https://" }],
                  })
                }
              >
                <Link2 size={14} /> Buton ({links}/{MAX_BUTTONS})
              </Button>
              <Button
                variant="secondary"
                disabled={headings >= MAX_HEADINGS}
                onClick={() =>
                  update({ blocks: [...draft.blocks, { type: "heading", label: {} }] })
                }
              >
                <Heading size={14} /> Başlık ({headings}/{MAX_HEADINGS})
              </Button>
            </div>
          }
        >
          {draft.blocks.length === 0 && (
            <p className="text-sm text-gray-500">Henüz buton yok. Yukarıdan ekle.</p>
          )}
          {draft.blocks.map((b, i) => (
            <div
              key={b.id ?? `new-${i}`}
              className={clsx(
                "flex gap-3 rounded-xl border p-3",
                b.type === "heading"
                  ? "border-dashed border-gray-300 bg-gray-50"
                  : "border-gray-200",
              )}
            >
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  className="px-1.5 py-1"
                  disabled={i === 0}
                  onClick={() => moveBlock(i, -1)}
                  aria-label="Yukarı"
                >
                  <ArrowUp size={14} />
                </Button>
                <Button
                  variant="ghost"
                  className="px-1.5 py-1"
                  disabled={i === draft.blocks.length - 1}
                  onClick={() => moveBlock(i, 1)}
                  aria-label="Aşağı"
                >
                  <ArrowDown size={14} />
                </Button>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Input
                  placeholder={
                    b.type === "heading"
                      ? `Başlık (${LANGUAGE_NAMES[lang]})`
                      : `Buton metni (${LANGUAGE_NAMES[lang]})`
                  }
                  maxLength={80}
                  value={b.label[lang] ?? ""}
                  onChange={(e) =>
                    setBlock(i, { ...b, label: { ...b.label, [lang]: e.target.value } })
                  }
                />
                {b.type === "link" && (
                  <Input
                    placeholder="https://…"
                    value={b.url}
                    onChange={(e) => setBlock(i, { ...b, url: e.target.value })}
                  />
                )}
              </div>
              <Button
                variant="danger"
                className="self-start px-2"
                onClick={() => update({ blocks: draft.blocks.filter((_, j) => j !== i) })}
                aria-label="Sil"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
        </Card>

        <Card title={`Sosyal bağlantılar · ${SOCIAL_NETWORKS.length} ağ`}>
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_NETWORKS.map((n) => (
              <Field key={n} label={SOCIAL_LABELS[n]}>
                <Input
                  placeholder={SOCIAL_PLACEHOLDERS[n]}
                  value={draft.socials[n] ?? ""}
                  onChange={(e) => update({ socials: { ...draft.socials, [n]: e.target.value } })}
                />
              </Field>
            ))}
          </div>
        </Card>

        <Card title="Ürünler ve diller">
          <Toggle
            checked={draft.showProducts}
            onChange={(v) => update({ showProducts: v })}
            label="Ürünlerimi sayfamda göster"
          />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-700">Sayfa dilleri (en fazla 4)</span>
            <div className="flex flex-wrap gap-3">
              {LANGUAGES.map((l) => (
                <label key={l} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={draft.languages.includes(l)}
                    onChange={() => toggleLanguage(l)}
                  />
                  {LANGUAGE_NAMES[l]}
                </label>
              ))}
            </div>
          </div>
          <Field label="Varsayılan dil" hint="Ziyaretçinin dili sayfanda yoksa bu dil gösterilir.">
            <select
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={draft.defaultLang}
              onChange={(e) => update({ defaultLang: e.target.value as Lang })}
            >
              {draft.languages.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_NAMES[l]}
                </option>
              ))}
            </select>
          </Field>
        </Card>

        <Card title="Takip kodları">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Meta Pixel ID">
              <Input
                inputMode="numeric"
                placeholder="123456789012345"
                value={draft.metaPixelId ?? ""}
                onChange={(e) => update({ metaPixelId: e.target.value || null })}
              />
            </Field>
            <Field label="Google Analytics ölçüm kimliği">
              <Input
                placeholder="G-XXXXXXX"
                value={draft.gaMeasurementId ?? ""}
                onChange={(e) => update({ gaMeasurementId: e.target.value || null })}
              />
            </Field>
          </div>
        </Card>
      </div>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <div className="mx-auto w-[340px] rounded-[44px] border-[10px] border-gray-900 bg-gray-900 shadow-xl">
          <iframe
            title="Önizleme"
            srcDoc={preview}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            className="h-[680px] w-full rounded-[34px] bg-white"
          />
        </div>
        <p className="mt-3 text-center text-xs text-gray-500">
          Önizleme kaydetmeden önce de güncellenir. Butonlara dokunabilirsin.
        </p>
      </div>
    </div>
  );
}
