"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { TrackMedia } from "@/lib/itunes";
import { appleMusicTrackUrl, spotifyTrackUrl } from "@/lib/listen-links";
import { ACCENTS, isFilled, type Nine, type NineSong } from "@/lib/nine";

export function NineBoard({ nine }: { nine: Nine }) {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {nine.songs.map((song, i) =>
        isFilled(song) ? <NineCard key={`${song.title}|${song.artist}|${i}`} song={song} index={i} /> : null,
      )}
    </ol>
  );
}

function NineCard({ song, index }: { song: NineSong; index: number }) {
  const [media, setMedia] = useState<TrackMedia | null>(null);
  const { title, artist } = song;
  useEffect(() => {
    let live = true;
    fetch(`/api/track?${new URLSearchParams({ title, artist })}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { media: TrackMedia | null } | null) => live && setMedia(data?.media ?? null))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [title, artist]);

  const link = "rounded-sm border border-paper/25 px-3 py-2 text-sm text-paper/90 hover:border-amber-soft";
  return (
    <li className="overflow-hidden rounded-md bg-ink-soft shadow-pin">
      <div
        className="relative flex aspect-[4/3] items-end p-4"
        style={{ background: `linear-gradient(150deg, ${ACCENTS[index]}, #0c0a09)` }}
      >
        {media && (
          <Image src={media.artworkUrl} alt="" fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="relative min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-soft">
            {index + 1}. {song.stage}
          </p>
          <h2 className="mt-1 break-words font-display text-2xl leading-tight text-paper">{title}</h2>
          <p className="mt-1 break-words text-sm text-paper/80">{artist}</p>
        </div>
      </div>
      <div className="space-y-4 p-4">
        {song.story.trim() && <p className="whitespace-pre-line break-words leading-relaxed text-paper/80">{song.story}</p>}
        {media?.previewUrl && (
          <div>
            <audio controls preload="none" src={media.previewUrl} className="w-full" aria-label={`Preview of ${title}`} />
            <p className="mt-1 text-xs text-paper/60">Preview provided courtesy of iTunes</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <a href={spotifyTrackUrl(song)} target="_blank" rel="noopener noreferrer" className={link}>
            Spotify
          </a>
          <a
            href={appleMusicTrackUrl({ ...song, appleMusicUrl: media?.appleMusicUrl })}
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            Apple Music
          </a>
        </div>
      </div>
    </li>
  );
}
