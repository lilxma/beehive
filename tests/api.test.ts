import type pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as buzz } from "@/app/api/buzz/route";
import { DELETE, PATCH } from "@/app/api/drops/[id]/route";
import { GET as listDrops, POST as createDrop } from "@/app/api/drops/route";
import { GET as hive } from "@/app/api/hive/route";
import { GET as jar } from "@/app/api/jar/route";
import { seed } from "../scripts/seed-lib.mjs";
import { resetDatabase } from "./setup-db";

process.env.SUPABASE_URL = process.env.TEST_SUPABASE_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;

let pool: pg.Pool;
let a: string;
let b: string;

beforeAll(async () => {
  if (!process.env.SUPABASE_URL) throw new Error("Set TEST_SUPABASE_URL. See README.");
  if (!["localhost", "127.0.0.1"].includes(new URL(process.env.SUPABASE_URL).hostname)) {
    throw new Error("TEST_SUPABASE_URL must point at localhost");
  }
  pool = await resetDatabase();
  await new Promise((resolve) => setTimeout(resolve, 1000)); // schema reload
});
afterAll(() => pool.end());

beforeEach(async () => {
  await pool.query("truncate public.people cascade");
  const client = await pool.connect();
  try {
    [a, b] = (await seed(client, ["A", "B"])).map((p) => p.token);
  } finally {
    client.release();
  }
});

const req = (token?: string, method = "GET", body?: unknown) =>
  new Request("http://localhost/api", {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const none = undefined as never;
const write = async (token: string, body: string, kind = "hive") =>
  (await (await createDrop(req(token, "POST", { kind, body }), none)).json()).drop;
const read = async (route: typeof hive, token: string, method = "GET") =>
  (await route(req(token, method), none)).json();

describe("token check", () => {
  it("gives 404 for a missing or unknown token on every route", async () => {
    for (const token of [undefined, "x".repeat(43)]) {
      const responses = await Promise.all([
        buzz(req(token, "POST"), none),
        hive(req(token), none),
        jar(req(token), none),
        listDrops(req(token), none),
        createDrop(req(token, "POST", { kind: "hive", body: "hi" }), none),
        PATCH(req(token, "PATCH", { body: "hi" }), ctx(crypto.randomUUID())),
        DELETE(req(token, "DELETE"), ctx(crypto.randomUUID())),
      ]);
      expect(responses.map((r) => r.status)).toEqual(Array(7).fill(404));
    }
  });
});

describe("hidden drops", () => {
  it("never shows the other person's text", async () => {
    await write(a, "secret surprise");
    for (const route of [hive, jar, listDrops]) {
      expect(JSON.stringify(await read(route, b))).not.toContain("secret surprise");
    }
    expect((await read(hive, b)).remaining).toBe(1);
  });

  it("can't be edited or deleted by the other person", async () => {
    const drop = await write(a, "original");
    expect((await PATCH(req(b, "PATCH", { body: "hacked" }), ctx(drop.id))).status).toBe(404);
    expect((await DELETE(req(b, "DELETE"), ctx(drop.id))).status).toBe(404);
    expect((await read(listDrops, a)).drops[0].body).toBe("original");
  });

  it("can be edited and deleted by the author", async () => {
    const drop = await write(a, "one");
    expect((await PATCH(req(a, "PATCH", { body: "two" }), ctx(drop.id))).status).toBe(200);
    expect((await read(listDrops, a)).drops[0].body).toBe("two");
    expect((await DELETE(req(a, "DELETE"), ctx(drop.id))).status).toBe(200);
    expect((await read(listDrops, a)).drops).toEqual([]);
  });

  it("locks once drawn", async () => {
    const drop = await write(a, "bzz");
    expect((await read(buzz, b, "POST")).body).toBe("bzz");
    expect((await PATCH(req(a, "PATCH", { body: "changed" }), ctx(drop.id))).status).toBe(404);
    expect((await DELETE(req(a, "DELETE"), ctx(drop.id))).status).toBe(404);
    expect((await read(jar, b)).drops[0].body).toBe("bzz");
  });
});

describe("messages and counters", () => {
  it("puts send-now in the jar without touching counters", async () => {
    await write(a, "now!", "direct");
    expect((await read(jar, b)).drops[0]).toMatchObject({ body: "now!", kind: "direct" });
    expect((await read(hive, a)).me.total).toBe(0);
  });

  it("counts buzzes for this week and all time", async () => {
    await read(buzz, a, "POST");
    await pool.query("update buzzes set created_at = created_at - interval '8 days'");
    await read(buzz, a, "POST");
    expect((await read(hive, b)).partner).toEqual({ name: "A", week: 1, total: 2 });
  });

  it("rejects bad input", async () => {
    for (const input of [{ kind: "hive", body: "  " }, { kind: "hive", body: "x".repeat(501) }, { kind: "nope", body: "hi" }]) {
      expect((await createDrop(req(a, "POST", input), none)).status).toBe(400);
    }
  });
});
