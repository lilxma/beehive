"use client";
import Link from "next/link";
import { useState } from "react";
import { Screen } from "@/components/pixel";
import { api, useApi, useToken } from "@/lib/client/api";

type Drop = { id: string; body: string };

export default function Stock() {
  const token = useToken();
  const { data, error, load } = useApi<{ drops: Drop[] }>(token, "drops");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(path: string, method: string, body: unknown, done: string) {
    setBusy(true);
    try {
      await api(token, path, method, body);
      setStatus(done);
      if (method !== "DELETE") {
        setText("");
        setEditing(undefined);
      }
      load();
    } catch (e) {
      setStatus((e as Error).message);
    }
    setBusy(false);
  }

  const off = busy || !text.trim();
  return (
    <Screen>
      <textarea className="panel h-32 w-full p-3" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="bzz..." aria-label="Your note" />
      {editing ? (
        <button className="btn" disabled={off} onClick={() => run(`drops/${editing}`, "PATCH", { body: text }, "Saved")}>Save changes</button>
      ) : (
        <div className="flex gap-3">
          <button className="btn" disabled={off} onClick={() => run("drops", "POST", { kind: "hive", body: text }, "Tucked into their hive")}>Hide in hive</button>
          <button className="btn" disabled={off} onClick={() => run("drops", "POST", { kind: "direct", body: text }, "Sent!")}>Send now</button>
        </div>
      )}
      <p role="status">{error || status}</p>
      {data?.drops.map((d) => (
        <div key={d.id} className="panel w-full p-3">
          <p className="whitespace-pre-wrap break-words">{d.body}</p>
          <div className="mt-2 flex justify-center gap-4 underline">
            <button onClick={() => { setEditing(d.id); setText(d.body); window.scrollTo(0, 0); }}>Edit</button>
            <button disabled={busy} onClick={() => run(`drops/${d.id}`, "DELETE", undefined, "Deleted")}>Delete</button>
          </div>
        </div>
      ))}
      <Link className="underline" href={`/h/${token}`}>Back to the hive</Link>
    </Screen>
  );
}
