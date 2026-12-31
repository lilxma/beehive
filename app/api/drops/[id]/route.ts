import { db, unwrap } from "@/lib/server/db";
import { badRequest, json, notFound, readBody, withMe } from "@/lib/server/http";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The author, kind and drawn_at filters are the permission check.
export const PATCH = withMe<Context>(async (me, request, { params }) => {
  const { id } = await params;
  if (!UUID.test(id)) return notFound();
  const { body } = await readBody(request);
  if (!body) return badRequest("Write 1 to 500 characters");
  const rows = unwrap(
    await db().from("drops").update({ body })
      .eq("id", id).eq("author_id", me.id).eq("kind", "hive").is("drawn_at", null)
      .select("id, body, created_at"),
  );
  return rows?.length ? json({ drop: rows[0] }) : notFound();
});

export const DELETE = withMe<Context>(async (me, _request, { params }) => {
  const { id } = await params;
  if (!UUID.test(id)) return notFound();
  const rows = unwrap(
    await db().from("drops").delete()
      .eq("id", id).eq("author_id", me.id).eq("kind", "hive").is("drawn_at", null)
      .select("id"),
  );
  return rows?.length ? json({ ok: true }) : notFound();
});
