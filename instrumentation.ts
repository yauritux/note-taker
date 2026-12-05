// Runs once before Next serves requests: make sure all tables exist.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureSchema } = await import("@/lib/schema");
    await ensureSchema();
  }
}
