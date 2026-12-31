"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Delivery } from "@/components/delivery";
import { Hive, Screen } from "@/components/pixel";
import { api, useToken, type Buzz } from "@/lib/client/api";

export default function Tap() {
  const token = useToken();
  const [buzz, setBuzz] = useState<Buzz>();
  const [error, setError] = useState("");
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    api<Buzz>(token, "buzz", "POST").then(setBuzz, (e) => setError(e.message));
  }, [token]);

  return (
    <Screen>
      <Hive wiggle={!buzz && !error} />
      {error && <p role="alert">{error}</p>}
      {buzz && (
        <>
          <Delivery body={buzz.body} />
          <Link className="btn" href={`/h/${token}/stock`}>Send one back</Link>
          <Link className="underline" href={`/h/${token}`}>Go to the hive</Link>
        </>
      )}
    </Screen>
  );
}
