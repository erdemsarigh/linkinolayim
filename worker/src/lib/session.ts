import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import type { Sql } from "postgres";
import type { AppEnv, SessionUser } from "../env";
import { randomToken, sha256Hex } from "./util";

export const SESSION_COOKIE = "lo_session";
const SESSION_TTL_DAYS = 30;

function isSecure(c: Context): boolean {
  return new URL(c.req.url).protocol === "https:";
}

export async function startSession(c: Context<AppEnv>, userId: string): Promise<void> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  await c.var.sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${await sha256Hex(token)}, ${userId}, ${expires})`;
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure(c),
    sameSite: "Lax",
    path: "/",
    expires,
  });
}

export async function endSession(c: Context<AppEnv>): Promise<void> {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await c.var.sql`DELETE FROM sessions WHERE token_hash = ${await sha256Hex(token)}`;
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
}

export async function findSessionUser(sql: Sql, token: string): Promise<SessionUser | null> {
  const [user] = await sql<SessionUser[]>`
    SELECT u.id, u.email, u.username
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${await sha256Hex(token)} AND s.expires_at > now()`;
  return user ?? null;
}

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  const user = token ? await findSessionUser(c.var.sql, token) : null;
  if (!user) throw new HTTPException(401, { message: "Oturum açmanız gerekiyor" });
  c.set("user", user);
  await next();
});
