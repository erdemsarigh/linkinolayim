export const LANGUAGES = ["tr", "en", "es", "ar"] as const;
export type Lang = (typeof LANGUAGES)[number];
export const RTL_LANGUAGES: readonly Lang[] = ["ar"];
export const LANGUAGE_NAMES: Record<Lang, string> = {
  tr: "Türkçe",
  en: "English",
  es: "Español",
  ar: "العربية",
};

export const MAX_BUTTONS = 12;
export const MAX_HEADINGS = 6;
export const USERNAME_CHANGE_DAYS = 14;
export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._]{1,28}[a-z0-9])$/;

export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "app",
  "assets",
  "go",
  "help",
  "linkinolayim",
  "login",
  "logout",
  "order",
  "orders",
  "root",
  "settings",
  "signup",
  "support",
  "www",
]);

export const SOCIAL_NETWORKS = [
  "instagram",
  "tiktok",
  "youtube",
  "linkedin",
  "x",
  "whatsapp",
  "website",
] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  x: "X",
  whatsapp: "WhatsApp",
  website: "Web sitesi",
};

export interface Theme {
  id: string;
  name: string;
  bg: string;
  text: string;
  muted: string;
  buttonBg: string;
  buttonText: string;
  buttonBorder: string;
  card: string;
  radius: string;
  font: string;
}

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, monospace";

export const THEMES: Theme[] = [
  {
    id: "classic",
    name: "Klasik",
    bg: "#ffffff",
    text: "#111827",
    muted: "#6b7280",
    buttonBg: "#111827",
    buttonText: "#ffffff",
    buttonBorder: "#111827",
    card: "#f3f4f6",
    radius: "14px",
    font: SANS,
  },
  {
    id: "midnight",
    name: "Gece",
    bg: "#0b1020",
    text: "#f8fafc",
    muted: "#94a3b8",
    buttonBg: "#1e293b",
    buttonText: "#f8fafc",
    buttonBorder: "#334155",
    card: "#111a2e",
    radius: "14px",
    font: SANS,
  },
  {
    id: "sunset",
    name: "Gün batımı",
    bg: "linear-gradient(160deg,#ff9a8b 0%,#ff6a88 55%,#ff99ac 100%)",
    text: "#ffffff",
    muted: "#ffe4e6",
    buttonBg: "rgba(255,255,255,0.2)",
    buttonText: "#ffffff",
    buttonBorder: "rgba(255,255,255,0.6)",
    card: "rgba(255,255,255,0.18)",
    radius: "999px",
    font: SANS,
  },
  {
    id: "ocean",
    name: "Okyanus",
    bg: "linear-gradient(180deg,#0ea5e9 0%,#1e3a8a 100%)",
    text: "#ffffff",
    muted: "#bae6fd",
    buttonBg: "#ffffff",
    buttonText: "#1e3a8a",
    buttonBorder: "#ffffff",
    card: "rgba(255,255,255,0.15)",
    radius: "12px",
    font: SANS,
  },
  {
    id: "forest",
    name: "Orman",
    bg: "#14301f",
    text: "#ecfdf5",
    muted: "#a7f3d0",
    buttonBg: "#ecfdf5",
    buttonText: "#14301f",
    buttonBorder: "#ecfdf5",
    card: "#1d4029",
    radius: "8px",
    font: SERIF,
  },
  {
    id: "ceramic",
    name: "Seramik",
    bg: "#f5efe6",
    text: "#3d2c1e",
    muted: "#8a7260",
    buttonBg: "#fffaf3",
    buttonText: "#3d2c1e",
    buttonBorder: "#d9c7b2",
    card: "#ede3d4",
    radius: "18px",
    font: SERIF,
  },
  {
    id: "neon",
    name: "Neon",
    bg: "#09090b",
    text: "#fafafa",
    muted: "#a1a1aa",
    buttonBg: "transparent",
    buttonText: "#a3e635",
    buttonBorder: "#a3e635",
    card: "#18181b",
    radius: "6px",
    font: MONO,
  },
  {
    id: "lavender",
    name: "Lavanta",
    bg: "#f3e8ff",
    text: "#3b0764",
    muted: "#7e22ce",
    buttonBg: "#7e22ce",
    buttonText: "#ffffff",
    buttonBorder: "#7e22ce",
    card: "#e9d5ff",
    radius: "16px",
    font: SANS,
  },
  {
    id: "mono",
    name: "Minimal",
    bg: "#fafafa",
    text: "#0a0a0a",
    muted: "#737373",
    buttonBg: "#fafafa",
    buttonText: "#0a0a0a",
    buttonBorder: "#0a0a0a",
    card: "#f0f0f0",
    radius: "0px",
    font: MONO,
  },
  {
    id: "gold",
    name: "Altın",
    bg: "#1c1917",
    text: "#fef3c7",
    muted: "#d6b370",
    buttonBg: "linear-gradient(90deg,#b8860b,#f5d061)",
    buttonText: "#1c1917",
    buttonBorder: "#d4a72c",
    card: "#292524",
    radius: "10px",
    font: SERIF,
  },
];

export const DEFAULT_THEME_ID = "classic";

export function getTheme(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? (THEMES[0] as Theme);
}

export const PRODUCT_TYPES = ["physical", "digital", "service"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const CURRENCIES = ["TRY", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Localized text: a value per language; the page's default language is the fallback. */
export type LocalizedText = Partial<Record<Lang, string>>;

export function pickText(
  text: LocalizedText | null | undefined,
  lang: Lang,
  fallback: Lang,
): string {
  if (!text) return "";
  return text[lang] || text[fallback] || Object.values(text).find(Boolean) || "";
}

export function formatPrice(cents: number, currency: string, lang: Lang = "tr"): string {
  const locale = { tr: "tr-TR", en: "en-US", es: "es-ES", ar: "ar" }[lang];
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}
