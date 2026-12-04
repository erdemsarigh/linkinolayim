import type { Sql } from "postgres";
import { RESERVED_USERNAMES, USERNAME_CHANGE_DAYS } from "../../../shared/constants";

export type UsernameStatus = "available" | "taken" | "reserved";

export async function usernameStatus(
  sql: Sql,
  username: string,
  forUserId?: string,
): Promise<UsernameStatus> {
  if (RESERVED_USERNAMES.has(username)) return "reserved";
  const [row] = await sql<{ owner: string }[]>`
    SELECT id AS owner FROM users WHERE username = ${username}
    UNION ALL
    SELECT user_id AS owner FROM username_holds WHERE username = ${username} AND expires_at > now()`;
  if (!row) return "available";
  return row.owner === forUserId ? "available" : "taken";
}

export class UsernameChangeTooSoonError extends Error {
  constructor(public readonly nextChangeAt: Date) {
    super("username change too soon");
  }
}

export function nextUsernameChangeAt(changedAt: Date | null): Date | null {
  if (!changedAt) return null;
  const next = new Date(changedAt.getTime() + USERNAME_CHANGE_DAYS * 86_400_000);
  return next > new Date() ? next : null;
}

/** Changes the username; the old name stays reserved for the owner and redirects for 14 days. */
export async function changeUsername(sql: Sql, userId: string, username: string): Promise<void> {
  await sql.begin(async (tx) => {
    const [user] = await tx<{ username: string; usernameChangedAt: Date | null }[]>`
      SELECT username, username_changed_at FROM users WHERE id = ${userId} FOR UPDATE`;
    if (!user || user.username === username) return;
    const next = nextUsernameChangeAt(user.usernameChangedAt);
    if (next) throw new UsernameChangeTooSoonError(next);
    const expires = new Date(Date.now() + USERNAME_CHANGE_DAYS * 86_400_000);
    await tx`DELETE FROM username_holds WHERE username = ${username} AND user_id = ${userId}`;
    await tx`
      INSERT INTO username_holds (username, user_id, expires_at)
      VALUES (${user.username}, ${userId}, ${expires})
      ON CONFLICT (username) DO UPDATE SET user_id = EXCLUDED.user_id, expires_at = EXCLUDED.expires_at`;
    await tx`
      UPDATE users SET username = ${username}, username_changed_at = now() WHERE id = ${userId}`;
    await tx`UPDATE pages SET updated_at = now() WHERE user_id = ${userId}`;
  });
}
