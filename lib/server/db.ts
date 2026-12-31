import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serviceRoleKey, supabaseUrl } from "./config";

let client: SupabaseClient | undefined;

/** Server only: the service role key bypasses row level security. */
export function db(): SupabaseClient {
  client ??= createClient(supabaseUrl(), serviceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function unwrap<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}
