import type { Sql } from "postgres";
import type { Lang, LocalizedText, SocialNetwork } from "../../../shared/constants";
import type { PageInput } from "../lib/schemas";

export interface Block {
  id: string;
  type: "link" | "heading";
  label: LocalizedText;
  url: string | null;
}

export interface Product {
  id: string;
  type: "physical" | "digital" | "service";
  name: LocalizedText;
  description: LocalizedText;
  priceCents: number;
  currency: string;
  emoji: string | null;
  imageUrl: string | null;
  deliveryUrl: string | null;
  deliveryNote: string | null;
  isActive: boolean;
  position: number;
}

export interface PageData {
  userId: string;
  username: string;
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
  updatedAt: Date;
  blocks: Block[];
}

export async function loadPage(sql: Sql, userId: string): Promise<PageData | null> {
  const [page] = await sql<Omit<PageData, "blocks">[]>`
    SELECT p.user_id, u.username, p.display_name, p.bio, p.avatar_url, p.theme, p.languages,
           p.default_lang, p.socials, p.show_products, p.meta_pixel_id, p.ga_measurement_id,
           p.updated_at
    FROM pages p JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ${userId}`;
  if (!page) return null;
  const blocks = await sql<Block[]>`
    SELECT id, type, label, url FROM blocks WHERE user_id = ${userId} ORDER BY position, created_at`;
  return { ...page, blocks: [...blocks] };
}

export type PageLookup = { page: PageData } | { redirectTo: string } | null;

export async function findPageByUsername(sql: Sql, username: string): Promise<PageLookup> {
  const [row] = await sql<{ id: string; current: string }[]>`
    SELECT id, username AS current FROM users WHERE username = ${username}
    UNION ALL
    SELECT u.id, u.username FROM username_holds h JOIN users u ON u.id = h.user_id
    WHERE h.username = ${username} AND h.expires_at > now()
    LIMIT 1`;
  if (!row) return null;
  if (row.current !== username) return { redirectTo: row.current };
  const page = await loadPage(sql, row.id);
  return page ? { page } : null;
}

export async function listActiveProducts(sql: Sql, userId: string): Promise<Product[]> {
  return [
    ...(await sql<Product[]>`
      SELECT * FROM products WHERE user_id = ${userId} AND is_active
      ORDER BY position, created_at`),
  ];
}

/** Saves the page; existing block ids are kept so tap statistics stay attached to them. */
export async function savePage(sql: Sql, userId: string, input: PageInput): Promise<void> {
  const socials = Object.fromEntries(Object.entries(input.socials).filter(([, v]) => v));
  await sql.begin(async (tx) => {
    await tx`
      UPDATE pages SET
        display_name = ${tx.json(input.displayName)},
        bio = ${tx.json(input.bio)},
        avatar_url = ${input.avatarUrl},
        theme = ${input.theme},
        languages = ${tx.json(input.languages)},
        default_lang = ${input.defaultLang},
        socials = ${tx.json(socials)},
        show_products = ${input.showProducts},
        meta_pixel_id = ${input.metaPixelId},
        ga_measurement_id = ${input.gaMeasurementId},
        updated_at = now()
      WHERE user_id = ${userId}`;
    const keepIds = input.blocks.flatMap((b) => (b.id ? [b.id] : []));
    await tx`
      DELETE FROM blocks WHERE user_id = ${userId}
      AND id NOT IN (SELECT jsonb_array_elements_text(${tx.json(keepIds)})::uuid)`;
    for (const [position, block] of input.blocks.entries()) {
      const url = block.type === "link" ? block.url : null;
      const updated = block.id
        ? await tx`
            UPDATE blocks SET type = ${block.type}, label = ${tx.json(block.label)}, url = ${url},
              position = ${position}
            WHERE id = ${block.id} AND user_id = ${userId}`
        : { count: 0 };
      if (updated.count === 0) {
        await tx`
          INSERT INTO blocks (user_id, type, label, url, position)
          VALUES (${userId}, ${block.type}, ${tx.json(block.label)}, ${url}, ${position})`;
      }
    }
  });
}
