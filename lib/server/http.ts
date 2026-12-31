import { hashToken } from "../../scripts/seed-lib.mjs";
import { db, unwrap } from "./db";

export type Me = { id: string; name: string };

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const notFound = () => json({ error: "Not found" }, 404);
export const badRequest = (error: string) => json({ error }, 400);

async function authenticate(request: Request): Promise<Me | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
  if (!token) return null;
  return unwrap(
    await db().from("people").select("id, name").eq("token_hash", hashToken(token)).maybeSingle(),
  );
}

/** Every API route goes through this. Unknown tokens get a 404. */
export function withMe<C = unknown>(handler: (me: Me, request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    try {
      const me = await authenticate(request);
      return me ? await handler(me, request, context) : notFound();
    } catch (error) {
      // Log the message only, never headers or tokens.
      console.error("API error:", error instanceof Error ? error.message : "unknown");
      return json({ error: "Something went wrong" }, 500);
    }
  };
}

export async function partnerOf(me: Me): Promise<Me> {
  return unwrap(await db().from("people").select("id, name").neq("id", me.id).single()) as Me;
}

/** Returns the trimmed note, or null if it isn't 1 to 500 characters. */
export async function readBody(request: Request): Promise<{ body: string | null; kind: unknown }> {
  const input = await request.json().catch(() => null);
  const text = typeof input?.body === "string" ? input.body.trim() : "";
  const length = [...text].length;
  const valid = length >= 1 && length <= 500 && !text.includes("\u0000");
  return { body: valid ? text : null, kind: input?.kind };
}
