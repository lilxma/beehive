"use client";
import { useState } from "react";
import { Bee, Scroll } from "./pixel";

export function Delivery({ body }: { body: string | null }) {
  const [open, setOpen] = useState(false);
  if (open) return <p className="panel unroll w-full whitespace-pre-wrap break-words p-5 text-xl">{body}</p>;
  return (
    <div className="flex h-36 flex-col items-center">
      <button className="fly flex flex-col items-center gap-1" onClick={() => setOpen(true)} disabled={!body} aria-label={body ? "Open the scroll" : "A bee"}>
        <Bee className="w-20" />
        {body && <Scroll className="w-16" />}
      </button>
      <p>{body ? "Tap the scroll!" : "The hive is empty, but they know you miss them."}</p>
    </div>
  );
}
