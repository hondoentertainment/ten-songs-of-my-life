"use client";

import { useEffect, useState } from "react";
import type { TrackMedia } from "@/lib/itunes";

const boards = new Map<string, Promise<(TrackMedia | null)[]>>();

function loadBoard(group: string) {
  let board = boards.get(group);
  if (!board) {
    board = fetch(`/api/tracks/${group}`)
      .then((response) => (response.ok ? response.json() : { tracks: [] }))
      .then((data: { tracks: (TrackMedia | null)[] }) => data.tracks)
      .catch(() => []);
    boards.set(group, board);
  }
  return board;
}

/** Null until the board loads, and for good if no match was found. The drawn cover stays. */
export function useTrackMedia(group: string, index: number): TrackMedia | null {
  const [media, setMedia] = useState<TrackMedia | null>(null);
  useEffect(() => {
    let live = true;
    loadBoard(group).then((tracks) => live && setMedia(tracks[index] ?? null));
    return () => {
      live = false;
    };
  }, [group, index]);
  return media;
}
