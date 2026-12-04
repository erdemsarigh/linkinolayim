import { createApp } from "../src/app";
import type { Env } from "../src/env";
import { TEST_DATABASE_URL } from "./global-setup";

export const app = createApp();

export const env: Env = { DATABASE_URL: TEST_DATABASE_URL, PAYMENTS_MODE: "test" };

export class Client {
  cookie = "";

  async request(path: string, init: RequestInit & { json?: unknown } = {}) {
    const headers = new Headers(init.headers);
    if (this.cookie) headers.set("Cookie", this.cookie);
    if (init.json !== undefined) headers.set("Content-Type", "application/json");
    if (!headers.has("User-Agent")) headers.set("User-Agent", "Mozilla/5.0 (iPhone) Instagram");
    const res = await app.request(
      `http://localhost${path}`,
      { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body },
      env,
    );
    const setCookie = res.headers.get("Set-Cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0] ?? "";
    return res;
  }
}

let counter = 0;
export function uniqueName(prefix = "user"): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter}`;
}

export async function signup(username = uniqueName()) {
  const client = new Client();
  const res = await client.request("/api/auth/signup", {
    method: "POST",
    json: { email: `${username}@example.com`, password: "password123", username },
  });
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${await res.text()}`);
  return { client, username };
}

export const basePage = {
  displayName: { tr: "Maya Seramik", en: "Maya Ceramics" },
  bio: { tr: "El yapımı", en: "Handmade" },
  avatarUrl: null,
  theme: "ceramic",
  languages: ["tr", "en"],
  defaultLang: "tr",
  socials: { instagram: "https://instagram.com/maya", x: "" },
  showProducts: true,
  metaPixelId: null,
  gaMeasurementId: null,
  blocks: [
    { type: "heading", label: { tr: "Mağaza", en: "Shop" } },
    {
      type: "link",
      label: { tr: "Sır rehberi", en: "Glaze guide" },
      url: "https://example.com/guide",
    },
  ],
};

// biome-ignore lint/suspicious/noExplicitAny: loosely typed API JSON in assertions
export type Json = any;
