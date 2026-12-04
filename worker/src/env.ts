import type { Sql } from "postgres";

export interface Env {
  DATABASE_URL: string;
  PAYMENTS_MODE?: "test" | "stripe";
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  ASSETS?: Fetcher;
  LOGIN_LIMITER?: RateLimit;
}

export interface SessionUser {
  id: string;
  email: string;
  username: string;
}

export type AppEnv = {
  Bindings: Env;
  Variables: { sql: Sql; user: SessionUser };
};
