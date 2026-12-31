import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashToken, seed } from "../scripts/seed-lib.mjs";
import { resetDatabase } from "./setup-db";

let pool: pg.Pool;
let me: string;
let them: string;

beforeAll(async () => {
  pool = await resetDatabase();
});
afterAll(() => pool.end());

beforeEach(async () => {
  await pool.query("truncate public.people cascade");
  const client = await pool.connect();
  try {
    await seed(client, ["Me", "Them"]);
  } finally {
    client.release();
  }
  const { rows } = await pool.query("select id, name from people");
  me = rows.find((r) => r.name === "Me").id;
  them = rows.find((r) => r.name === "Them").id;
});

const stock = (n: number, to = me, from = them) =>
  pool.query(
    "insert into drops (author_id, recipient_id, kind, body) select $1, $2, 'hive', 'note ' || g from generate_series(1, $3::int) g",
    [from, to, n],
  );
const buzz = async (person = me, limit: number | null = null) =>
  (await pool.query("select * from buzz($1, $2)", [person, limit])).rows[0];
const age = (interval: string) =>
  pool.query("update buzzes set created_at = created_at - $1::interval", [interval]);
const count = async (sql: string) => Number((await pool.query(sql)).rows[0].count);

describe("buzz()", () => {
  it("returns the same result during the cooldown", async () => {
    await stock(3);
    const first = await buzz();
    const again = await buzz();
    expect(first.is_new).toBe(true);
    expect(again).toEqual({ ...first, is_new: false });
    expect(await count("select count(*) from buzzes")).toBe(1);
  });

  it("counts again after 60 seconds", async () => {
    await stock(3);
    await buzz();
    await age("61 seconds");
    expect((await buzz()).is_new).toBe(true);
  });

  it("never repeats a drop", async () => {
    await stock(5);
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      seen.add((await buzz()).drop_id);
      await age("61 seconds");
    }
    expect(seen.size).toBe(5);
    expect((await buzz()).drop_id).toBeNull();
  });

  it("counts a buzz on an empty hive", async () => {
    expect(await buzz()).toEqual({ drop_id: null, body: null, remaining: 0, is_new: true });
    expect(await count("select count(*) from buzzes")).toBe(1);
  });

  it("only draws drops written for you", async () => {
    await stock(3, them, me);
    expect((await buzz(me)).drop_id).toBeNull();
    expect((await buzz(them)).drop_id).not.toBeNull();
  });

  it("handles concurrent buzzes by one person as one", async () => {
    await stock(10);
    const results = await Promise.all(Array.from({ length: 10 }, () => buzz()));
    expect(results.filter((r) => r.is_new)).toHaveLength(1);
    expect(new Set(results.map((r) => r.drop_id)).size).toBe(1);
    expect(await count("select count(*) from drops where drawn_at is not null")).toBe(1);
  });

  it("handles both people buzzing at once", async () => {
    await stock(1, me, them);
    await stock(1, them, me);
    const [a, b] = await Promise.all([buzz(me), buzz(them)]);
    expect(a.drop_id).not.toBeNull();
    expect(b.drop_id).not.toBeNull();
    expect(a.drop_id).not.toBe(b.drop_id);
  });

  it("stops drawing at the daily limit but still counts", async () => {
    await stock(3);
    // Keeps both buzzes on the same day, whenever the test runs.
    const hour = new Date().getUTCHours();
    const zone = hour < 12 ? "UTC" : "Etc/GMT+12";
    const run = async () => (await pool.query("select * from buzz($1, 1, $2)", [me, zone])).rows[0];
    expect((await run()).drop_id).not.toBeNull();
    await age("61 seconds");
    const second = await run();
    expect(second).toMatchObject({ drop_id: null, remaining: 2, is_new: true });
    await age("2 days");
    expect((await run()).drop_id).not.toBeNull();
  });
});

describe("access", () => {
  it("blocks public roles", async () => {
    const client = await pool.connect();
    try {
      for (const role of ["anon", "authenticated"]) {
        await client.query(`set role ${role}`);
        await expect(client.query("select * from people")).rejects.toThrow(/permission denied/);
        await expect(client.query("select * from buzz($1)", [me])).rejects.toThrow(/permission denied/);
      }
      await client.query("set role service_role");
      await expect(client.query("select * from buzz($1)", [me])).resolves.toBeDefined();
    } finally {
      await client.query("reset role");
      client.release();
    }
  });
});

describe("seed", () => {
  it("stores only token hashes and refuses to run twice", async () => {
    await pool.query("truncate people cascade");
    const client = await pool.connect();
    try {
      const [first] = await seed(client, ["A", "B"]);
      const { rows } = await client.query("select token_hash from people where name = 'A'");
      expect(rows[0].token_hash).toBe(hashToken(first.token));
      await expect(seed(client, ["C", "D"])).rejects.toThrow(/already exist/);
    } finally {
      client.release();
    }
  });
});
