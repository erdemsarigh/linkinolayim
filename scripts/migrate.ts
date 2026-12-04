import { runMigrations } from "./migrations";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}
const ran = await runMigrations(url);
console.log(ran.length ? `Applied: ${ran.join(", ")}` : "Database is up to date");
