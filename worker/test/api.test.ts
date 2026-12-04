import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "../src/lib/stripe";
import { basePage, Client, type Json, signup, uniqueName } from "./helpers";

describe("auth", () => {
  it("signs up, reads the session and logs in again", async () => {
    const { client, username } = await signup();
    const me = await client.request("/api/me");
    expect(me.status).toBe(200);
    expect(((await me.json()) as Json).user.username).toBe(username);

    await client.request("/api/auth/logout", { method: "POST", json: {} });
    expect((await client.request("/api/me")).status).toBe(401);

    const bad = await new Client().request("/api/auth/login", {
      method: "POST",
      json: { email: `${username}@example.com`, password: "wrong-password" },
    });
    expect(bad.status).toBe(401);
    const unknown = await new Client().request("/api/auth/login", {
      method: "POST",
      json: { email: `nobody-${username}@example.com`, password: "password123" },
    });
    expect(unknown.status).toBe(401);
    const ok = await client.request("/api/auth/login", {
      method: "POST",
      json: { email: `${username}@example.com`, password: "password123" },
    });
    expect(ok.status).toBe(200);
  });

  it("rejects taken, reserved and invalid usernames", async () => {
    const { username } = await signup();
    const client = new Client();
    const check = async (u: string) =>
      ((await (await client.request(`/api/username/check?u=${u}`)).json()) as Json).status;
    expect(await check(username)).toBe("taken");
    expect(await check("admin")).toBe("reserved");
    expect(await check("A")).toBe("invalid");
    expect(await check(uniqueName("free"))).toBe("available");
    const dup = await client.request("/api/auth/signup", {
      method: "POST",
      json: { email: `${uniqueName()}@example.com`, password: "password123", username },
    });
    expect(dup.status).toBe(409);
  });

  it("requires JSON for API mutations", async () => {
    const res = await new Client().request("/api/auth/login", {
      method: "POST",
      body: "email=a@b.co&password=x",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    expect(res.status).toBe(415);
  });
});

describe("page", () => {
  it("saves the page and renders it publicly in the visitor's language", async () => {
    const { client, username } = await signup();
    const saved = await client.request("/api/page", { method: "PUT", json: basePage });
    expect(saved.status).toBe(200);
    const body: Json = await saved.json();
    expect(body.blocks).toHaveLength(2);
    expect(body.socials).toEqual({ instagram: "https://instagram.com/maya" });

    const tr = await client.request(`/@${username}`);
    expect(tr.status).toBe(200);
    const trHtml = await tr.text();
    expect(trHtml).toContain("Maya Seramik");
    expect(trHtml).toContain(`/go/${body.blocks[1].id}`);
    expect(tr.headers.get("Cache-Control")).toBe("no-cache");

    const en = await client.request(`/@${username}`, { headers: { "Accept-Language": "en-US" } });
    expect(await en.text()).toContain("Maya Ceramics");

    const again = await client.request(`/@${username}`, {
      headers: { "If-None-Match": tr.headers.get("ETag") ?? "" },
    });
    expect(again.status).toBe(304);
  });

  it("keeps block ids on re-save and escapes user content", async () => {
    const { client, username } = await signup();
    const first: Json = await (
      await client.request("/api/page", { method: "PUT", json: basePage })
    ).json();
    const linkId = first.blocks[1].id;
    const next = {
      ...basePage,
      displayName: { tr: "<script>alert(1)</script>" },
      blocks: [{ ...first.blocks[1] }],
    };
    const second: Json = await (
      await client.request("/api/page", { method: "PUT", json: next })
    ).json();
    expect(second.blocks).toEqual([first.blocks[1]]);
    expect(second.blocks[0].id).toBe(linkId);
    const html = await (await client.request(`/@${username}`)).text();
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("validates limits and unsafe links", async () => {
    const { client } = await signup();
    const tooMany = {
      ...basePage,
      blocks: Array.from({ length: 13 }, () => ({
        type: "link",
        label: { tr: "x" },
        url: "https://example.com",
      })),
    };
    expect((await client.request("/api/page", { method: "PUT", json: tooMany })).status).toBe(400);
    const unsafe = {
      ...basePage,
      blocks: [{ type: "link", label: { tr: "x" }, url: "javascript:alert(1)" }],
    };
    expect((await client.request("/api/page", { method: "PUT", json: unsafe })).status).toBe(400);
  });

  it("renders a live preview of an unsaved draft", async () => {
    const { client } = await signup();
    const res = await client.request("/api/preview", {
      method: "POST",
      json: { draft: { ...basePage, displayName: { tr: "Taslak isim" } }, lang: "tr" },
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Taslak isim");
  });
});

describe("tracking and stats", () => {
  it("counts visits and taps", async () => {
    const { client, username } = await signup();
    const page: Json = await (
      await client.request("/api/page", { method: "PUT", json: basePage })
    ).json();
    const link = page.blocks[1];
    const visitor = new Client();
    await visitor.request(`/@${username}`);
    await visitor.request(`/@${username}`);
    const go = await visitor.request(`/go/${link.id}`);
    expect(go.status).toBe(302);
    expect(go.headers.get("Location")).toBe("https://example.com/guide");
    const me: Json = await (await client.request("/api/me")).json();
    const social = await visitor.request(`/go/s/${me.user.id}/instagram`);
    expect(social.headers.get("Location")).toBe("https://instagram.com/maya");
    await visitor.request(`/@${username}`, { headers: { "User-Agent": "Googlebot" } });

    const stats: Json = await (await client.request("/api/stats?days=30")).json();
    expect(stats.totalViews).toBe(2);
    expect(stats.totalClicks).toBe(2);
    expect(stats.blocks[0]).toMatchObject({ id: link.id, clicks: 1 });
    expect(stats.socials).toEqual([{ network: "instagram", clicks: 1 }]);
    expect(stats.daily).toHaveLength(31);
  });
});

describe("username change", () => {
  it("redirects the old name and enforces the 14-day rule", async () => {
    const { client, username } = await signup();
    const newName = uniqueName("new");
    const res = await client.request("/api/account/username", {
      method: "PUT",
      json: { username: newName },
    });
    expect(res.status).toBe(200);
    const old = await new Client().request(`/@${username}`);
    expect(old.status).toBe(302);
    expect(old.headers.get("Location")).toBe(`/@${newName}`);

    const other = new Client();
    const check: Json = await (await other.request(`/api/username/check?u=${username}`)).json();
    expect(check.status).toBe("taken");

    const tooSoon = await client.request("/api/account/username", {
      method: "PUT",
      json: { username: uniqueName("again") },
    });
    expect(tooSoon.status).toBe(429);
  });
});

describe("products and checkout", () => {
  const product = {
    type: "digital",
    name: { tr: "Sır rehberi e-kitap", en: "Glaze e-book" },
    description: { tr: "PDF" },
    priceCents: 12000,
    currency: "TRY",
    emoji: "📘",
    imageUrl: null,
    deliveryUrl: "https://example.com/download/ebook.pdf",
    deliveryNote: "Keyifli okumalar",
    isActive: true,
  };

  it("lists products on the page and completes a test-mode order with delivery", async () => {
    const { client, username } = await signup();
    await client.request("/api/page", { method: "PUT", json: basePage });
    const created = await client.request("/api/products", { method: "POST", json: product });
    expect(created.status).toBe(201);
    const p: Json = await created.json();

    const profile = await (await new Client().request(`/@${username}`)).text();
    expect(profile).toContain("Sır rehberi e-kitap");
    expect(profile).toContain(`/@${username}/p/${p.id}`);

    const visitor = new Client();
    const detail = await visitor.request(`/@${username}/p/${p.id}`);
    expect(detail.status).toBe(200);

    const form = new URLSearchParams({ email: "buyer@example.com", name: "Ali" });
    const checkout = await visitor.request(`/@${username}/p/${p.id}/checkout`, {
      method: "POST",
      body: form,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    expect(checkout.status).toBe(303);
    const location = checkout.headers.get("Location") ?? "";
    const orderPage = await visitor.request(new URL(location).pathname + new URL(location).search);
    const html = await orderPage.text();
    expect(html).toContain("Ödemeniz alındı");
    expect(html).toContain("https://example.com/download/ebook.pdf");

    const orderPath = new URL(location).pathname;
    expect((await visitor.request(`${orderPath}?t=wrong`)).status).toBe(404);

    const orders: Json = await (await client.request("/api/orders")).json();
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ status: "paid", buyerEmail: "buyer@example.com" });
    expect(orders[0].accessToken).toBeUndefined();

    const stats: Json = await (await client.request("/api/stats")).json();
    expect(stats.revenue).toEqual([{ currency: "TRY", amountCents: 12000, orders: 1 }]);
    expect(orders[0].testMode).toBe(true);

    expect((await client.request(`/api/products/${p.id}`, { method: "DELETE" })).status).toBe(200);
    const afterDelete = await visitor.request(
      new URL(location).pathname + new URL(location).search,
    );
    expect(await afterDelete.text()).toContain("https://example.com/download/ebook.pdf");
  });

  it("isolates products between users", async () => {
    const a = await signup();
    const b = await signup();
    const p: Json = await (
      await a.client.request("/api/products", { method: "POST", json: product })
    ).json();
    const res = await b.client.request(`/api/products/${p.id}`, { method: "PUT", json: product });
    expect(res.status).toBe(404);
    expect((await b.client.request(`/api/products/${p.id}`, { method: "DELETE" })).status).toBe(
      404,
    );
    expect(await (await b.client.request("/api/products")).json()).toEqual([]);
  });
});

describe("stripe webhook signature", () => {
  it("accepts a valid signature and rejects tampering", async () => {
    const secret = "whsec_test";
    const payload = '{"id":"evt_1"}';
    const t = 1_700_000_000;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const mac = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`)),
    );
    const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
    expect(await verifyStripeSignature(payload, `t=${t},v1=${hex}`, secret, t)).toBe(true);
    expect(await verifyStripeSignature(`${payload} `, `t=${t},v1=${hex}`, secret, t)).toBe(false);
    expect(await verifyStripeSignature(payload, `t=${t},v1=${hex}`, secret, t + 3600)).toBe(false);
  });
});
