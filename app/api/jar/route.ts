import { db, unwrap } from "@/lib/server/db";
import { json, withMe } from "@/lib/server/http";

export const GET = withMe(async (me) => {
  const drops = unwrap(
    await db()
      .from("drops")
      .select("id, kind, body, drawn_at")
      .eq("recipient_id", me.id)
      .not("drawn_at", "is", null)
      .order("drawn_at", { ascending: false })
      .limit(500),
  );
  return json({ drops });
});
