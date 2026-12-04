import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  CURRENCIES,
  formatPrice,
  LANGUAGE_NAMES,
  type Lang,
  PRODUCT_TYPES,
  pickText,
} from "../../../shared/constants";
import { api, type PageDraft, type Product, type ProductInput } from "../api";
import { LangTabs } from "../components/LangTabs";
import { Button, Card, ErrorText, Field, Input, Textarea, Toggle } from "../components/ui";

const TYPE_LABELS = {
  physical: "Fiziksel ürün",
  digital: "Dijital ürün",
  service: "Hizmet",
} as const;

const EMPTY: ProductInput = {
  type: "digital",
  name: {},
  description: {},
  priceCents: 0,
  currency: "TRY",
  emoji: "🛍️",
  imageUrl: null,
  deliveryUrl: null,
  deliveryNote: null,
  isActive: true,
};

function ProductForm({
  initial,
  languages,
  onSave,
  onCancel,
}: {
  initial: ProductInput;
  languages: Lang[];
  onSave: (p: ProductInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [p, setP] = useState(initial);
  const [price, setPrice] = useState((initial.priceCents / 100).toFixed(2));
  const [lang, setLang] = useState<Lang>(languages[0] ?? "tr");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<ProductInput>) => setP({ ...p, ...patch });

  async function submit() {
    if (!price.trim()) return setError("Fiyat gir");
    const cents = Math.round(Number(price.replace(",", ".")) * 100);
    if (!Number.isFinite(cents) || cents < 0) return setError("Geçerli bir fiyat gir");
    setBusy(true);
    setError("");
    try {
      await onSave({ ...p, priceCents: cents });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title={initial === EMPTY ? "Yeni ürün" : "Ürünü düzenle"}
      actions={<LangTabs languages={languages} value={lang} onChange={setLang} />}
    >
      <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
        <Field label="Emoji">
          <Input
            maxLength={8}
            value={p.emoji ?? ""}
            onChange={(e) => set({ emoji: e.target.value || null })}
          />
        </Field>
        <Field label={`Ad (${LANGUAGE_NAMES[lang]})`}>
          <Input
            maxLength={100}
            value={p.name[lang] ?? ""}
            onChange={(e) => set({ name: { ...p.name, [lang]: e.target.value } })}
          />
        </Field>
      </div>
      <Field label={`Açıklama (${LANGUAGE_NAMES[lang]})`}>
        <Textarea
          rows={3}
          value={p.description[lang] ?? ""}
          onChange={(e) => set({ description: { ...p.description, [lang]: e.target.value } })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Tür">
          <select
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={p.type}
            onChange={(e) => set({ type: e.target.value as ProductInput["type"] })}
          >
            {PRODUCT_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Fiyat">
          <Input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Para birimi">
          <select
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={p.currency}
            onChange={(e) => set({ currency: e.target.value })}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Görsel bağlantısı" hint="İsteğe bağlı; yoksa emoji gösterilir.">
        <Input
          placeholder="https://…"
          value={p.imageUrl ?? ""}
          onChange={(e) => set({ imageUrl: e.target.value || null })}
        />
      </Field>
      <Field
        label="Teslimat bağlantısı"
        hint="Ödemeden sonra alıcıya gösterilir (dosya, kurs, takvim linki…)."
      >
        <Input
          placeholder="https://…"
          value={p.deliveryUrl ?? ""}
          onChange={(e) => set({ deliveryUrl: e.target.value || null })}
        />
      </Field>
      <Field
        label="Teslimat notu"
        hint="Ödemeden sonra gösterilir: kupon kodu, adres bilgisi, talimatlar…"
      >
        <Textarea
          rows={2}
          value={p.deliveryNote ?? ""}
          onChange={(e) => set({ deliveryNote: e.target.value || null })}
        />
      </Field>
      <Toggle checked={p.isActive} onChange={(v) => set({ isActive: v })} label="Satışta" />
      <ErrorText>{error}</ErrorText>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Vazgeç
        </Button>
        <Button onClick={submit} disabled={busy}>
          Kaydet
        </Button>
      </div>
    </Card>
  );
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [page, setPage] = useState<PageDraft | null>(null);
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const load = useCallback(async () => setProducts(await api<Product[]>("/products")), []);
  useEffect(() => {
    void load();
    api<PageDraft>("/page").then(setPage);
  }, [load]);

  if (!products || !page) return <div className="text-gray-500">Yükleniyor…</div>;
  const languages = page.languages;

  async function save(input: ProductInput) {
    if (editing === "new") await api("/products", { json: input });
    else if (editing) await api(`/products/${editing.id}`, { method: "PUT", json: input });
    setEditing(null);
    await load();
  }

  async function remove(p: Product) {
    if (!confirm("Bu ürün silinsin mi?")) return;
    await api(`/products/${p.id}`, { method: "DELETE" });
    await load();
  }

  async function move(i: number, delta: number) {
    if (!products) return;
    const next = [...products];
    const [p] = next.splice(i, 1);
    if (!p) return;
    next.splice(i + delta, 0, p);
    setProducts(next);
    await api("/products/reorder", { json: { ids: next.map((x) => x.id) } });
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Ürünler ve hizmetler</h1>
        {!editing && (
          <Button onClick={() => setEditing("new")}>
            <Plus size={16} /> Ürün ekle
          </Button>
        )}
      </div>
      {editing && (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? EMPTY : editing}
          languages={languages}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      {products.length === 0 && !editing && (
        <Card>
          <p className="text-sm text-gray-600">
            Sattığın her şey isminin altında görünür. İlk ürününü ekle.
          </p>
        </Card>
      )}
      <div className="flex flex-col gap-2">
        {products.map((p, i) => (
          <div
            key={p.id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3"
          >
            <div className="flex flex-col">
              <Button
                variant="ghost"
                className="px-1.5 py-0.5"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                aria-label="Yukarı"
              >
                <ArrowUp size={12} />
              </Button>
              <Button
                variant="ghost"
                className="px-1.5 py-0.5"
                disabled={i === products.length - 1}
                onClick={() => move(i, 1)}
                aria-label="Aşağı"
              >
                <ArrowDown size={12} />
              </Button>
            </div>
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-2xl">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                p.emoji || "🛍️"
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">
                {pickText(p.name, page.defaultLang, page.defaultLang)}
              </div>
              <div className="text-sm text-gray-500">
                {TYPE_LABELS[p.type]} · {formatPrice(p.priceCents, p.currency)}
                {!p.isActive && " · Satışta değil"}
              </div>
            </div>
            <Button variant="ghost" onClick={() => setEditing(p)} aria-label="Düzenle">
              <Pencil size={14} />
            </Button>
            <Button variant="danger" onClick={() => remove(p)} aria-label="Sil">
              <Trash2 size={14} />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
