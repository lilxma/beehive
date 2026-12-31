"use client";
import Link from "next/link";
import { Scroll, Screen } from "@/components/pixel";
import { useApi, useToken } from "@/lib/client/api";

type Note = { id: string; body: string; drawn_at: string };

export default function Jar() {
  const token = useToken();
  const { data, error } = useApi<{ drops: Note[] }>(token, "jar");
  return (
    <Screen>
      {error && <p role="alert">{error}</p>}
      {data?.drops.length === 0 && <p>Your jar is empty. Go buzz!</p>}
      {data?.drops.map((n) => (
        <article key={n.id} className="panel flex w-full flex-col items-center gap-2 p-3">
          <Scroll />
          <p className="whitespace-pre-wrap break-words">{n.body}</p>
          <time className="text-sm">{new Date(n.drawn_at).toLocaleDateString()}</time>
        </article>
      ))}
      <Link className="underline" href={`/h/${token}`}>Back to the hive</Link>
    </Screen>
  );
}
