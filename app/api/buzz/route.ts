import { dailyDropLimit, timezone } from "@/lib/server/config";
import { db, unwrap } from "@/lib/server/db";
import { json, withMe } from "@/lib/server/http";

export const POST = withMe(async (me) => {
  const result = unwrap(
    await db()
      .rpc("buzz", { p_person_id: me.id, p_daily_limit: dailyDropLimit(), p_timezone: timezone() })
      .single(),
  );
  // Task 4 sends the ping here, only when result.is_new.
  return json(result);
});
