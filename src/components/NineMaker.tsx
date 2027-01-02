"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NineBoard } from "@/components/NineBoard";
import type { SongChoice } from "@/lib/itunes";
import { LIMITS, NINE_KEY, emptyNine, encodeNine, isFilled, parseNine, type Nine, type NineSong } from "@/lib/nine";
import { drawPoster } from "@/lib/poster";

const field =
  "w-full rounded-sm border border-paper/25 bg-ink px-3 py-2.5 text-base text-paper placeholder:text-paper/40 focus:border-amber-soft focus:outline-none focus:ring-1 focus:ring-amber-soft";
const button =
  "inline-flex min-h-11 items-center rounded-sm border border-paper/25 px-4 py-2 text-sm text-paper hover:border-amber-soft disabled:opacity-40";

export function NineMaker() {
  const [nine, setNine] = useState<Nine | null>(null);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let saved: Nine | null = null;
    try {
      saved = parseNine(JSON.parse(localStorage.getItem(NINE_KEY) ?? "null"));
    } catch {
      // Nothing usable is saved, so start with an empty board.
    }
    setNine(saved ?? emptyNine());
  }, []);

  function change(next: Nine) {
    setNine(next);
    setMessage("");
    try {
      localStorage.setItem(NINE_KEY, JSON.stringify(next));
    } catch {
      setMessage("This browser is not saving. Copy the link before you leave.");
    }
  }

  if (!nine) return <main className="hero-wash min-h-screen" />;
  const filled = nine.songs.filter(isFilled).length;

  function changeSong(index: number, patch: Partial<NineSong>) {
    if (nine) change({ ...nine, songs: nine.songs.map((song, i) => (i === index ? { ...song, ...patch } : song)) });
  }

  async function share() {
    if (!nine) return;
    const url = `${window.location.origin}/nine#${await encodeNine(nine)}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. It holds the board as it is now, so copy it again after changes.");
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  async function savePoster() {
    if (!nine) return;
    const blob = await drawPoster(nine, window.location.host);
    if (!blob) return setMessage("This browser could not draw the picture.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nine-songs.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Picture saved.");
  }

  return (
    <main className="hero-wash min-h-screen">
      <div className={`mx-auto px-4 py-10 sm:px-6 ${preview ? "max-w-6xl" : "max-w-3xl"}`}>
        <Link href="/" className="text-sm text-paper/70 hover:text-amber-soft">
          ← 9 Songs of My Life
        </Link>
        <h1 className="mt-6 font-display text-[clamp(2.2rem,7vw,3.8rem)] leading-none">Make your own nine</h1>
        <p className="mt-4 max-w-prose leading-relaxed text-paper/75">
          One song for each stage of your life, and a line about why. Rename the stages to fit. It saves in this browser as
          you go, and nobody sees it until you share the link.
        </p>

        <div className="sticky top-0 z-40 -mx-4 mt-6 flex flex-wrap items-center gap-2 bg-ink/95 px-4 py-3 sm:-mx-6 sm:px-6">
          <span className="mr-auto text-sm text-paper/80">{filled} of 9 chosen</span>
          <button type="button" className={button} aria-pressed={preview} disabled={!filled} onClick={() => setPreview(!preview)}>
            {preview ? "Keep editing" : "See the board"}
          </button>
          <button type="button" className={button} disabled={!filled} onClick={savePoster}>
            Save as a picture
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-sm bg-amber-glow px-4 py-2 text-sm font-semibold text-ink hover:bg-amber-soft disabled:opacity-40"
            disabled={!filled}
            onClick={share}
          >
            Copy share link
          </button>
          <p role="status" className="w-full text-sm text-amber-soft empty:hidden">
            {message}
          </p>
        </div>

        {preview ? (
          <div className="mt-6">
            <NineBoard nine={nine} />
          </div>
        ) : (
          <>
            <label className="mt-6 block text-sm text-paper/80">
              Your name, if you want it on the board
              <input
                className={`${field} mt-1`}
                value={nine.name}
                maxLength={LIMITS.name}
                onChange={(event) => change({ ...nine, name: event.target.value })}
              />
            </label>
            <ol className="mt-6 space-y-6">
              {nine.songs.map((song, i) => (
                <SongEditor key={i} song={song} number={i + 1} onChange={(patch) => changeSong(i, patch)} />
              ))}
            </ol>
            <button
              type="button"
              className={`${button} mt-8`}
              onClick={() => {
                if (window.confirm("Clear all nine songs? This can’t be undone.")) change(emptyNine());
              }}
            >
              Start over
            </button>
          </>
        )}
      </div>
    </main>
  );
}

function SongEditor({ song, number, onChange }: { song: NineSong; number: number; onChange: (patch: Partial<NineSong>) => void }) {
  const [choices, setChoices] = useState<SongChoice[] | null>(null);
  const [note, setNote] = useState("");
  const latest = useRef(0);

  async function find() {
    const term = `${song.title} ${song.artist}`.trim();
    if (term.length < 2) return setNote("Type part of a title or artist first.");
    const turn = ++latest.current;
    setNote("Searching…");
    setChoices(null);
    const response = await fetch(`/api/search?${new URLSearchParams({ q: term })}`).catch(() => null);
    const data = response?.ok ? ((await response.json()) as { songs: SongChoice[] }) : null;
    if (turn !== latest.current) return;
    setChoices(data?.songs ?? null);
    setNote(
      !data
        ? "Search isn’t working right now. What you typed is kept, so you can carry on."
        : data.songs.length
          ? "Choose the right one:"
          : "No match. What you typed is kept.",
    );
  }

  return (
    <li className="rounded-md border border-paper/15 bg-ink-soft/80 p-4 sm:p-5">
      <fieldset>
        <legend className="sr-only">Song {number}</legend>
        <label className="flex items-center gap-3 font-display text-xl text-amber-soft">
          <span aria-hidden="true">{number}.</span>
          <span className="sr-only">Stage {number}</span>
          <input
            className="w-full min-w-0 border-b border-transparent bg-transparent py-1 hover:border-paper/30 focus:border-amber-soft focus:outline-none"
            value={song.stage}
            maxLength={LIMITS.stage}
            onChange={(event) => onChange({ stage: event.target.value })}
          />
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-paper/80">
            Song
            <input className={`${field} mt-1`} value={song.title} maxLength={LIMITS.title} onChange={(e) => onChange({ title: e.target.value })} />
          </label>
          <label className="text-sm text-paper/80">
            Artist
            <input className={`${field} mt-1`} value={song.artist} maxLength={LIMITS.artist} onChange={(e) => onChange({ artist: e.target.value })} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className={button} onClick={find}>
            Find the song
          </button>
          <span role="status" className="text-sm text-paper/75">
            {note}
          </span>
        </div>
        {choices && choices.length > 0 && (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {choices.map((choice) => (
              <li key={`${choice.title}|${choice.artist}`}>
                <button
                  type="button"
                  className="h-full w-full rounded-sm border border-paper/20 px-3 py-2 text-left text-sm hover:border-amber-soft"
                  onClick={() => {
                    onChange({ title: choice.title.slice(0, LIMITS.title), artist: choice.artist.slice(0, LIMITS.artist) });
                    setChoices(null);
                    setNote("Chosen.");
                  }}
                >
                  <span className="block text-paper">{choice.title}</span>
                  <span className="text-paper/70">{choice.artist}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="mt-3 block text-sm text-paper/80">
          Why this one
          <textarea
            className={`${field} mt-1`}
            rows={2}
            value={song.story}
            maxLength={LIMITS.story}
            placeholder="Where were you when you heard it?"
            onChange={(e) => onChange({ story: e.target.value })}
          />
        </label>
      </fieldset>
    </li>
  );
}
