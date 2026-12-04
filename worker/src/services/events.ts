import type { Sql } from "postgres";

export interface TrackedEvent {
  userId: string;
  kind: "view" | "click" | "social" | "product_view";
  blockId?: string | null;
  productId?: string | null;
  social?: string | null;
  lang?: string | null;
  referrerHost?: string | null;
}

export async function trackEvent(sql: Sql, e: TrackedEvent): Promise<void> {
  await sql`
    INSERT INTO events (user_id, kind, block_id, product_id, social, lang, referrer_host)
    VALUES (${e.userId}, ${e.kind}, ${e.blockId ?? null}, ${e.productId ?? null},
            ${e.social ?? null}, ${e.lang ?? null}, ${e.referrerHost ?? null})`;
}

export interface Stats {
  days: number;
  totalViews: number;
  totalClicks: number;
  daily: { day: string; views: number; clicks: number }[];
  blocks: { id: string; label: Record<string, string>; url: string | null; clicks: number }[];
  socials: { network: string; clicks: number }[];
  products: { id: string; name: Record<string, string>; views: number; orders: number }[];
  referrers: { host: string; views: number }[];
  revenue: { currency: string; amountCents: number; orders: number }[];
}

// Revenue only counts orders from the current payment mode, so demo sales never mix with real ones.
export async function getStats(
  sql: Sql,
  userId: string,
  days: number,
  testMode: boolean,
): Promise<Stats> {
  const since = new Date(Date.now() - days * 86_400_000);
  const [daily, blocks, socials, products, referrers, revenue] = await Promise.all([
    sql<{ day: string; views: number; clicks: number }[]>`
      SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
             COUNT(e.id) FILTER (WHERE e.kind = 'view')::int AS views,
             COUNT(e.id) FILTER (WHERE e.kind IN ('click', 'social'))::int AS clicks
      FROM generate_series(date_trunc('day', ${since}::timestamptz), date_trunc('day', now()),
                           interval '1 day') AS d(day)
      LEFT JOIN events e ON e.user_id = ${userId} AND date_trunc('day', e.created_at) = d.day
      GROUP BY d.day ORDER BY d.day`,
    sql<Stats["blocks"]>`
      SELECT b.id, b.label, b.url, COUNT(e.id)::int AS clicks
      FROM blocks b
      LEFT JOIN events e ON e.block_id = b.id AND e.kind = 'click' AND e.created_at >= ${since}
      WHERE b.user_id = ${userId} AND b.type = 'link'
      GROUP BY b.id ORDER BY clicks DESC, b.position`,
    sql<Stats["socials"]>`
      SELECT social AS network, COUNT(*)::int AS clicks FROM events
      WHERE user_id = ${userId} AND kind = 'social' AND created_at >= ${since}
      GROUP BY social ORDER BY clicks DESC`,
    sql<Stats["products"]>`
      SELECT p.id, p.name,
        (SELECT COUNT(*) FROM events e WHERE e.product_id = p.id AND e.kind = 'product_view'
           AND e.created_at >= ${since})::int AS views,
        (SELECT COUNT(*) FROM orders o WHERE o.product_id = p.id AND o.status = 'paid'
           AND o.test_mode = ${testMode} AND o.created_at >= ${since})::int AS orders
      FROM products p WHERE p.user_id = ${userId} ORDER BY views DESC, p.position`,
    sql<Stats["referrers"]>`
      SELECT referrer_host AS host, COUNT(*)::int AS views FROM events
      WHERE user_id = ${userId} AND kind = 'view' AND referrer_host IS NOT NULL
        AND created_at >= ${since}
      GROUP BY referrer_host ORDER BY views DESC LIMIT 10`,
    sql<Stats["revenue"]>`
      SELECT currency, SUM(amount_cents)::int AS amount_cents, COUNT(*)::int AS orders
      FROM orders WHERE seller_id = ${userId} AND status = 'paid' AND test_mode = ${testMode}
        AND created_at >= ${since}
      GROUP BY currency`,
  ]);
  return {
    days,
    totalViews: daily.reduce((n, d) => n + d.views, 0),
    totalClicks: daily.reduce((n, d) => n + d.clicks, 0),
    daily: [...daily],
    blocks: [...blocks],
    socials: [...socials],
    products: [...products],
    referrers: [...referrers],
    revenue: [...revenue],
  };
}
