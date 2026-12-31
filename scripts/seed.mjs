import pg from "pg";
import { seed } from "./seed-lib.mjs";

const { DATABASE_URL, APP_URL = "http://localhost:3000" } = process.env;
if (!DATABASE_URL) {
  console.error("Set DATABASE_URL in .env.local");
  process.exit(1);
}

const client = new pg.Client({ connectionString: DATABASE_URL });
try {
  await client.connect();
  const base = APP_URL.replace(/\/+$/, "");
  const people = await seed(client, process.argv.slice(2));
  console.log("Save these now. They cannot be shown again.\n");
  for (const p of people) {
    console.log(`${p.name}\n  NFC tag:     ${base}/tap/${p.token}\n  Home screen: ${base}/h/${p.token}\n  ntfy topic:  ${p.topic}\n`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
