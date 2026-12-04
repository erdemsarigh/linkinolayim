import { z } from "zod";
import {
  CURRENCIES,
  LANGUAGES,
  MAX_BUTTONS,
  MAX_HEADINGS,
  PRODUCT_TYPES,
  SOCIAL_NETWORKS,
  THEMES,
  USERNAME_PATTERN,
} from "../../../shared/constants";
import { isSafeUrl } from "./util";

const lang = z.enum(LANGUAGES);
const localized = (max: number) => z.record(lang, z.string().trim().max(max));
const safeUrl = z.string().trim().max(2000).refine(isSafeUrl, "Geçersiz bağlantı");
const httpsUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v.startsWith("https://") && isSafeUrl(v), "https:// ile başlamalı");
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z
    .union([schema, z.literal("")])
    .nullish()
    .transform((v) => (v ? v : null));

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_PATTERN, "3-30 karakter: harf, rakam, nokta ve alt çizgi");

export const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(200),
  username: usernameSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const blockSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().uuid().optional(),
    type: z.literal("link"),
    label: localized(80),
    url: safeUrl,
  }),
  z.object({ id: z.string().uuid().optional(), type: z.literal("heading"), label: localized(80) }),
]);

export const pageSchema = z
  .object({
    displayName: localized(60),
    bio: localized(300),
    avatarUrl: optional(httpsUrl),
    theme: z.enum(THEMES.map((t) => t.id) as [string, ...string[]]),
    languages: z.array(lang).min(1).max(LANGUAGES.length),
    defaultLang: lang,
    socials: z.record(z.enum(SOCIAL_NETWORKS), z.union([safeUrl, z.literal("")])),
    showProducts: z.boolean(),
    metaPixelId: optional(
      z
        .string()
        .trim()
        .regex(/^\d{5,20}$/, "Pixel ID yalnızca rakam"),
    ),
    gaMeasurementId: optional(
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^G-[A-Z0-9]{4,15}$/, "G-XXXXXXX biçiminde olmalı"),
    ),
    blocks: z.array(blockSchema).max(MAX_BUTTONS + MAX_HEADINGS),
  })
  .superRefine((page, ctx) => {
    if (!page.languages.includes(page.defaultLang)) {
      ctx.addIssue({
        code: "custom",
        path: ["defaultLang"],
        message: "Varsayılan dil seçili olmalı",
      });
    }
    if (new Set(page.languages).size !== page.languages.length) {
      ctx.addIssue({ code: "custom", path: ["languages"], message: "Tekrarlanan dil" });
    }
    const links = page.blocks.filter((b) => b.type === "link").length;
    if (links > MAX_BUTTONS) {
      ctx.addIssue({ code: "custom", path: ["blocks"], message: `En fazla ${MAX_BUTTONS} buton` });
    }
    if (page.blocks.length - links > MAX_HEADINGS) {
      ctx.addIssue({
        code: "custom",
        path: ["blocks"],
        message: `En fazla ${MAX_HEADINGS} başlık`,
      });
    }
  });

export type PageInput = z.infer<typeof pageSchema>;

export const productSchema = z.object({
  type: z.enum(PRODUCT_TYPES),
  name: localized(100).refine((v) => Object.values(v).some((s) => s), "Ürün adı gerekli"),
  description: localized(2000),
  priceCents: z.number().int().min(0).max(100_000_000),
  currency: z.enum(CURRENCIES),
  emoji: optional(z.string().trim().max(8)),
  imageUrl: optional(httpsUrl),
  deliveryUrl: optional(safeUrl),
  deliveryNote: optional(z.string().trim().max(2000)),
  isActive: z.boolean(),
});

export type ProductInput = z.infer<typeof productSchema>;

export const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().max(120).optional(),
});
