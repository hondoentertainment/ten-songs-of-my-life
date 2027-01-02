/** A visitor's own nine songs. Kept in their browser, and carried whole inside a share link. */
export type NineSong = { stage: string; title: string; artist: string; story: string };
export type Nine = { name: string; songs: NineSong[] };

export const STAGES = [
  "Childhood",
  "Teens",
  "Leaving home",
  "First love",
  "A hard year",
  "Friends",
  "The big move",
  "Starting over",
  "Right now",
];
export const ACCENTS = ["#c2410c", "#b45309", "#92400e", "#be123c", "#7c3aed", "#0f766e", "#1d4ed8", "#f59e0b", "#eab308"];
export const LIMITS = { name: 60, stage: 40, title: 120, artist: 120, story: 400 };
export const NINE_KEY = "nine.mine.v1";

export function emptyNine(): Nine {
  return { name: "", songs: STAGES.map((stage) => ({ stage, title: "", artist: "", story: "" })) };
}

export const isFilled = (song: NineSong) => Boolean(song.title.trim() && song.artist.trim());
export const boardTitle = (nine: Nine) => (nine.name.trim() ? `${nine.name.trim()}’s nine songs` : "Nine songs");

/** Reads untrusted data, from a link or storage. Always nine songs, each field text and cut to size. */
export function parseNine(data: unknown): Nine | null {
  if (typeof data !== "object" || data === null) return null;
  const { name, songs } = data as { name?: unknown; songs?: unknown };
  if (!Array.isArray(songs)) return null;
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
  return {
    name: text(name, LIMITS.name),
    songs: STAGES.map((stage, i) => {
      const song = (songs[i] ?? {}) as Record<string, unknown>;
      return {
        stage: text(song.stage, LIMITS.stage) || stage,
        title: text(song.title, LIMITS.title),
        artist: text(song.artist, LIMITS.artist),
        story: text(song.story, LIMITS.story),
      };
    }),
  };
}

/** Packs a board for the part of an address after `#`, which browsers do not send to the server. */
export async function encodeNine(nine: Nine): Promise<string> {
  const rows = [nine.name, ...nine.songs.map((s) => [s.stage, s.title, s.artist, s.story])];
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(rows)), new CompressionStream("deflate-raw"));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function decodeNine(packed: string): Promise<Nine | null> {
  try {
    const binary = atob(packed.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = await pipe(Uint8Array.from(binary, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"));
    const rows = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    if (!Array.isArray(rows)) return null;
    const [name, ...songs] = rows as [unknown, ...unknown[]];
    const nine = parseNine({
      name,
      songs: songs.map((row) => {
        const [stage, title, artist, story] = Array.isArray(row) ? row : [];
        return { stage, title, artist, story };
      }),
    });
    return nine?.songs.some(isFilled) ? nine : null;
  } catch {
    return null;
  }
}

/** A small link can unpack to something huge, so this stops well past the size of any real board. */
const MAX_BYTES = 100_000;

async function pipe(input: Uint8Array<ArrayBuffer>, transform: CompressionStream | DecompressionStream) {
  const reader = new Blob([input]).stream().pipeThrough(transform).getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("Too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
