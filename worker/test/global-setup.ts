import postgres from "postgres";
import { runMigrations } from "../../scripts/migrations";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/linkinolayim_test";

export default async function setup() {
  const dbName = new URL(TEST_DATABASE_URL).pathname.slice(1);
  // The test database is dropped and recreated on every run; refuse anything not clearly a test DB.
  if (!dbName.endsWith("_test")) {
    throw new Error(
      `TEST_DATABASE_URL must point to a database ending in "_test" (got "${dbName}")`,
    );
  }
  const admin = postgres(TEST_DATABASE_URL.replace(/\/[^/?]+(\?|$)/, "/postgres$1"), {
    max: 1,
    onnotice: () => {},
  });
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  await admin.end();
  await runMigrations(TEST_DATABASE_URL);
}
