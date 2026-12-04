import postgres, { type Sql } from "postgres";

export function createSql(databaseUrl: string): Sql {
  // prepare:false keeps the client compatible with Neon's pooled (PgBouncer) endpoint.
  return postgres(databaseUrl, {
    max: 5,
    prepare: false,
    fetch_types: false,
    onnotice: () => {},
    transform: { column: { from: postgres.toCamel } },
  });
}
