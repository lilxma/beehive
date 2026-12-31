import { timezone } from "@/lib/server/config";
import { db, unwrap } from "@/lib/server/db";
import { json, partnerOf, withMe } from "@/lib/server/http";

type Count = { person_id: string; week: number; total: number };

export const GET = withMe(async (me) => {
  const partner = await partnerOf(me);
  const counts = unwrap(await db().rpc("hive_counts", { p_timezone: timezone() })) as Count[];
  const { count, error } = await db()
    .from("drops")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", me.id)
    .eq("kind", "hive")
    .is("drawn_at", null);
  if (error) throw new Error(error.message);

  const person = (p: { id: string; name: string }) => {
    const c = counts.find((row) => row.person_id === p.id);
    return { name: p.name, week: c?.week ?? 0, total: c?.total ?? 0 };
  };
  return json({ me: person(me), partner: person(partner), remaining: count ?? 0 });
});
