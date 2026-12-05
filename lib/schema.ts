// Creates missing tables: better-auth's first (via its migrator), then notes (FKs "user").
// Kept out of db.ts to avoid a db.ts <-> auth.ts import cycle.
import { getMigrations } from "better-auth/db/migration";
import { auth } from "@/lib/auth";
import { db, NOTES_DDL } from "@/lib/db";

const globalForSchema = globalThis as unknown as { schemaReady?: Promise<void> };

async function migrate() {
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations(); // no-op when nothing (tables, columns, indexes) is pending
  db.exec(NOTES_DDL);
}

/** Idempotent; runs at most once per process. */
export function ensureSchema(): Promise<void> {
  return (globalForSchema.schemaReady ??= migrate());
}
