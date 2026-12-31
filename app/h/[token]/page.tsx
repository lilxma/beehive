"use client";
import Link from "next/link";
import { useState } from "react";
import { Delivery } from "@/components/delivery";
import { Hive, Screen } from "@/components/pixel";
import { api, useApi, useToken, type Buzz, type HiveData } from "@/lib/client/api";

export default function Home() {
  const token = useToken();
  const { data, error, load } = useApi<HiveData>(token, "hive");
  const [buzz, setBuzz] = useState<Buzz & { key: number }>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  async function send() {
    setBusy(true);
    setFailed("");
    try {
      setBuzz({ ...(await api<Buzz>(token, "buzz", "POST")), key: Date.now() });
      load();
    } catch (e) {
      setFailed((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Screen>
      <Hive wiggle={busy} />
      {(error || failed) && <p role="alert">{error || failed}</p>}
      {buzz && <Delivery key={buzz.key} body={buzz.body} />}
      <button className="btn" onClick={send} disabled={busy}>Buzz!</button>
      {data && (
        <>
          <div className="grid w-full grid-cols-2 gap-3">
            {[data.me, data.partner].map((p, i) => (
              <div key={i} className="panel p-3">
                <p className="truncate">{p.name}</p>
                <p className="text-3xl">{p.week}</p>
                <p className="text-sm">this week · {p.total} ever</p>
              </div>
            ))}
          </div>
          <p>{data.remaining} notes waiting in your hive</p>
        </>
      )}
      <nav className="flex gap-3">
        <Link className="btn" href={`/h/${token}/stock`}>Write</Link>
        <Link className="btn" href={`/h/${token}/jar`}>Honey jar</Link>
      </nav>
    </Screen>
  );
}
