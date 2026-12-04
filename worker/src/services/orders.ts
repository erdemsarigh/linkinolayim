import type { Sql } from "postgres";
import { randomToken } from "../lib/util";

export interface Order {
  id: string;
  sellerId: string;
  productId: string | null;
  productName: string;
  amountCents: number;
  currency: string;
  status: "pending" | "paid" | "cancelled";
  buyerEmail: string;
  buyerName: string | null;
  accessToken: string;
  stripeSessionId: string | null;
  deliveryUrl: string | null;
  deliveryNote: string | null;
  testMode: boolean;
  createdAt: Date;
  paidAt: Date | null;
}

export async function createOrder(
  sql: Sql,
  input: {
    sellerId: string;
    productId: string;
    productName: string;
    amountCents: number;
    currency: string;
    buyerEmail: string;
    buyerName: string | null;
    deliveryUrl: string | null;
    deliveryNote: string | null;
    testMode: boolean;
  },
): Promise<Order> {
  const [order] = await sql<Order[]>`
    INSERT INTO orders ${sql({
      seller_id: input.sellerId,
      product_id: input.productId,
      product_name: input.productName,
      amount_cents: input.amountCents,
      currency: input.currency,
      buyer_email: input.buyerEmail,
      buyer_name: input.buyerName,
      delivery_url: input.deliveryUrl,
      delivery_note: input.deliveryNote,
      test_mode: input.testMode,
      access_token: randomToken(24),
    })}
    RETURNING *`;
  return order as Order;
}

export async function setStripeSession(sql: Sql, orderId: string, sessionId: string) {
  await sql`UPDATE orders SET stripe_session_id = ${sessionId} WHERE id = ${orderId}`;
}

export async function markOrderPaid(sql: Sql, orderId: string): Promise<void> {
  await sql`
    UPDATE orders SET status = 'paid', paid_at = now()
    WHERE id = ${orderId} AND status = 'pending'`;
}

export async function getOrder(sql: Sql, orderId: string): Promise<Order | null> {
  const [order] = await sql<Order[]>`SELECT * FROM orders WHERE id = ${orderId}`;
  return order ?? null;
}

export async function listOrders(sql: Sql, sellerId: string): Promise<Order[]> {
  return [
    ...(await sql<Order[]>`
      SELECT * FROM orders WHERE seller_id = ${sellerId} ORDER BY created_at DESC LIMIT 200`),
  ];
}
