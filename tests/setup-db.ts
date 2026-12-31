import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

/** Wipes the public schema and applies every migration. Local databases only. */
export async function resetDatabase(): Promise<pg.Pool> {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Set TEST_DATABASE_URL to a disposable local Postgres. See README.");
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
    throw new Error("TEST_DATABASE_URL must point at localhost");
  }
  const pool = new pg.Pool({ connectionString: url, max: 12 });
  await pool.query(`
    drop schema public cascade;
    create schema public;
    do $$ begin
      if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
      if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
      if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
    end $$;
    grant usage on schema public to anon, authenticated, service_role;
  `);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await pool.query(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await pool.query("notify pgrst, 'reload schema'");
  return pool;
}
