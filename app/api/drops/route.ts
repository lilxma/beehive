import { db, unwrap } from "@/lib/server/db";
import { badRequest, json, partnerOf, readBody, withMe } from "@/lib/server/http";

export const GET = withMe(async (me) => {
  const drops = unwrap(
    await db()
      .from("drops")
      .select("id, body, created_at")
      .eq("author_id", me.id)
      .eq("kind", "hive")
      .is("drawn_at", null)
      .order("created_at", { ascending: false }),
  );
  return json({ drops });
});

export const POST = withMe(async (me, request) => {
  const { body, kind } = await readBody(request);
  if (!body) return badRequest("Write 1 to 500 characters");
  if (kind !== "hive" && kind !== "direct") return badRequest("kind must be hive or direct");

  const partner = await partnerOf(me);
  const drop = unwrap(
    await db()
      .from("drops")
      .insert({
        author_id: me.id,
        recipient_id: partner.id,
        kind,
        body,
        drawn_at: kind === "direct" ? new Date().toISOString() : null,
      })
      .select("id, kind, body, created_at")
      .single(),
  );
  // Task 4 pings the partner here for direct messages.
  return json({ drop }, 201);
});
