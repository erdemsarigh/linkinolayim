import type { Sql } from "postgres";
import type { ProductInput } from "../lib/schemas";
import type { Product } from "./pages";

export async function listProducts(sql: Sql, userId: string): Promise<Product[]> {
  return [
    ...(await sql<Product[]>`
      SELECT * FROM products WHERE user_id = ${userId} ORDER BY position, created_at`),
  ];
}

export async function getProduct(sql: Sql, userId: string, id: string): Promise<Product | null> {
  const [row] = await sql<
    Product[]
  >`SELECT * FROM products WHERE id = ${id} AND user_id = ${userId}`;
  return row ?? null;
}

function columns(sql: Sql, input: ProductInput) {
  return {
    type: input.type,
    name: sql.json(input.name),
    description: sql.json(input.description),
    price_cents: input.priceCents,
    currency: input.currency,
    emoji: input.emoji,
    image_url: input.imageUrl,
    delivery_url: input.deliveryUrl,
    delivery_note: input.deliveryNote,
    is_active: input.isActive,
  };
}

export async function createProduct(sql: Sql, userId: string, input: ProductInput) {
  const [{ next } = { next: 0 }] = await sql<{ next: number }[]>`
    SELECT COALESCE(MAX(position) + 1, 0)::int AS next FROM products WHERE user_id = ${userId}`;
  const [row] = await sql<Product[]>`
    INSERT INTO products ${sql({ ...columns(sql, input), user_id: userId, position: next })}
    RETURNING *`;
  return row as Product;
}

export async function updateProduct(sql: Sql, userId: string, id: string, input: ProductInput) {
  const [row] = await sql<Product[]>`
    UPDATE products SET ${sql({ ...columns(sql, input), updated_at: new Date() })}
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING *`;
  return row ?? null;
}

export async function deleteProduct(sql: Sql, userId: string, id: string): Promise<boolean> {
  const result = await sql`DELETE FROM products WHERE id = ${id} AND user_id = ${userId}`;
  return result.count > 0;
}

export async function reorderProducts(sql: Sql, userId: string, ids: string[]): Promise<void> {
  await sql.begin(async (tx) => {
    for (const [position, id] of ids.entries()) {
      await tx`UPDATE products SET position = ${position} WHERE id = ${id} AND user_id = ${userId}`;
    }
  });
}
