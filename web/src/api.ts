import type { Lang, LocalizedText, ProductType, SocialNetwork } from "../../shared/constants";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  init: { method?: string; json?: unknown } = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.json !== undefined ? "POST" : "GET"),
    headers: init.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
    credentials: "same-origin",
  });
  const isJson = res.headers.get("Content-Type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    throw new ApiError(
      (isJson && (data as { error?: string }).error) || "İstek başarısız",
      res.status,
    );
  }
  return data as T;
}

export interface User {
  id: string;
  email: string;
  username: string;
}

export type Block =
  | { id?: string; type: "link"; label: LocalizedText; url: string }
  | { id?: string; type: "heading"; label: LocalizedText };

export interface PageDraft {
  username?: string;
  displayName: LocalizedText;
  bio: LocalizedText;
  avatarUrl: string | null;
  theme: string;
  languages: Lang[];
  defaultLang: Lang;
  socials: Partial<Record<SocialNetwork, string>>;
  showProducts: boolean;
  metaPixelId: string | null;
  gaMeasurementId: string | null;
  blocks: Block[];
}

export interface Product {
  id: string;
  type: ProductType;
  name: LocalizedText;
  description: LocalizedText;
  priceCents: number;
  currency: string;
  emoji: string | null;
  imageUrl: string | null;
  deliveryUrl: string | null;
  deliveryNote: string | null;
  isActive: boolean;
}

export type ProductInput = Omit<Product, "id">;

export interface Stats {
  days: number;
  totalViews: number;
  totalClicks: number;
  daily: { day: string; views: number; clicks: number }[];
  blocks: { id: string; label: LocalizedText; url: string | null; clicks: number }[];
  socials: { network: SocialNetwork; clicks: number }[];
  products: { id: string; name: LocalizedText; views: number; orders: number }[];
  referrers: { host: string; views: number }[];
  revenue: { currency: string; amountCents: number; orders: number }[];
}

export interface Order {
  id: string;
  productName: string;
  amountCents: number;
  currency: string;
  status: "pending" | "paid" | "cancelled";
  buyerEmail: string;
  buyerName: string | null;
  testMode: boolean;
  createdAt: string;
  paidAt: string | null;
}

export type UsernameStatus = "available" | "taken" | "reserved" | "invalid";
