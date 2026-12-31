function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const supabaseUrl = () => required("SUPABASE_URL");
export const serviceRoleKey = () => required("SUPABASE_SERVICE_ROLE_KEY");
export const timezone = () => process.env.APP_TIMEZONE || "America/Vancouver";

export function dailyDropLimit(): number | null {
  const raw = process.env.DAILY_DROP_LIMIT?.trim();
  if (!raw) return null;
  const limit = Number(raw);
  if (!Number.isInteger(limit) || limit < 0) throw new Error("DAILY_DROP_LIMIT must be a whole number");
  return limit;
}
