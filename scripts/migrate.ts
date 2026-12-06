// Manual schema setup (the server also does this on startup via instrumentation.ts).
// Uses better-auth's programmatic migrator: the CLI can't load bun:sqlite.
import { ensureSchema } from '../lib/schema';

await ensureSchema();
console.log('schema: ready');
