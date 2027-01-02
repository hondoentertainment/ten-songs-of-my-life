"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NineBoard } from "@/components/NineBoard";
import { boardTitle, decodeNine, type Nine } from "@/lib/nine";

export function NineView() {
  const [nine, setNine] = useState<Nine | null | undefined>();
  useEffect(() => {
    const read = () => decodeNine(window.location.hash.slice(1)).then(setNine);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return (
    <main className="hero-wash min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {nine === undefined ? null : nine ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-soft">Nine stages, nine songs</p>
            <h1 className="mb-8 mt-3 break-words font-display text-[clamp(2.2rem,6vw,3.8rem)] leading-none">{boardTitle(nine)}</h1>
            <NineBoard nine={nine} />
          </>
        ) : (
          <>
            <h1 className="font-display text-4xl">This link is not complete</h1>
            <p className="mt-4 max-w-prose text-paper/75">
              The board travels inside the link, and part of it is missing. Ask for the link again, copied whole.
            </p>
          </>
        )}
        <p className="mt-10">
          <Link href="/make" className="inline-flex rounded-sm bg-amber-glow px-5 py-3 font-semibold text-ink hover:bg-amber-soft">
            Make your own nine
          </Link>
        </p>
      </div>
    </main>
  );
}
