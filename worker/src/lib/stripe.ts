import { timingSafeEqual } from "./password";

const API = "https://api.stripe.com/v1";

export interface CheckoutSession {
  id: string;
  url: string | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  metadata: Record<string, string> | null;
}

async function stripeRequest<T>(key: string, path: string, body?: URLSearchParams): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body,
  });
  const data = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Stripe error: ${data.error?.message ?? res.status}`);
  return data;
}

export function createCheckoutSession(
  key: string,
  input: {
    orderId: string;
    productName: string;
    amountCents: number;
    currency: string;
    email: string;
    successUrl: string;
    cancelUrl: string;
  },
): Promise<CheckoutSession> {
  const body = new URLSearchParams({
    mode: "payment",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    customer_email: input.email,
    client_reference_id: input.orderId,
    "metadata[order_id]": input.orderId,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": input.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(input.amountCents),
    "line_items[0][price_data][product_data][name]": input.productName,
  });
  return stripeRequest<CheckoutSession>(key, "/checkout/sessions", body);
}

export function retrieveCheckoutSession(key: string, id: string): Promise<CheckoutSession> {
  return stripeRequest<CheckoutSession>(key, `/checkout/sessions/${encodeURIComponent(id)}`);
}

const TOLERANCE_SECONDS = 300;

/** Verifies a `Stripe-Signature` header (v1 HMAC-SHA256 scheme). */
export async function verifyStripeSignature(
  payload: string,
  header: string | undefined,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const timestamp = Number(parts.find(([k]) => k === "t")?.[1]);
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!timestamp || signatures.length === 0 || Math.abs(now - timestamp) > TOLERANCE_SECONDS) {
    return false;
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${payload}`)),
  );
  return signatures.some((sig) => {
    const bytes = sig.match(/.{2}/g)?.map((h) => Number.parseInt(h, 16)) ?? [];
    return timingSafeEqual(mac, new Uint8Array(bytes));
  });
}
