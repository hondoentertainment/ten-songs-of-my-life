import type { TrackPin } from "@/data/chapters";

/** What the public iTunes Search API adds to a song. It needs no key. */
export type TrackMedia = {
  artworkUrl: string;
  previewUrl?: string;
  appleMusicUrl?: string;
};

type SearchResult = {
  trackName?: unknown;
  artistName?: unknown;
  artworkUrl100?: unknown;
  previewUrl?: unknown;
  trackViewUrl?: unknown;
};

function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\((feat|ft|with)\b[^)]*\)|\[(feat|ft|with)\b[^\]]*\]/g, "")
    .replace(/\s+-\s+(\d{4}\s+)?(remaster|mono|stereo).*$|\((\d{4}\s+)?(remaster|mono|stereo)[^)]*\)/g, "")
    .replace(/&/g, " and ")
    .replace(/[’'.,!?]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function appleUrl(value: unknown, hosts: RegExp): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.test(url.hostname) ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Takes a result only when the title matches and the artist is the same act. A wrong cover
 * is worse than the drawn one, so covers, karaoke and live versions are passed over.
 */
export function pickMatch(results: unknown, pin: Pick<TrackPin, "title" | "artist">): TrackMedia | null {
  if (!Array.isArray(results)) return null;
  const title = normalize(pin.title);
  const artist = normalize(pin.artist);
  for (const result of results as SearchResult[]) {
    if (typeof result?.trackName !== "string" || typeof result.artistName !== "string") continue;
    if (normalize(result.trackName) !== title) continue;
    const found = ` ${normalize(result.artistName)} `;
    if (!found.includes(` ${artist} `) && !` ${artist} `.includes(found)) continue;
    const artwork = appleUrl(result.artworkUrl100, /^is\d-ssl\.mzstatic\.com$/);
    if (!artwork) continue;
    return {
      artworkUrl: artwork.replace(/\/\d+x\d+bb\./, "/600x600bb."),
      previewUrl: appleUrl(result.previewUrl, /\.apple\.com$/),
      appleMusicUrl: appleUrl(result.trackViewUrl, /^(music|itunes)\.apple\.com$/),
    };
  }
  return null;
}

const THIRTY_DAYS = 60 * 60 * 24 * 30;

/** Null when Apple can't be reached or turns the request away. */
async function search(term: string, limit: number, fetcher: typeof fetch): Promise<unknown> {
  const query = new URLSearchParams({ term, media: "music", entity: "song", country: "US", limit: String(limit) });
  try {
    const response = await fetcher(`https://itunes.apple.com/search?${query}`, {
      next: { revalidate: THIRTY_DAYS },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return ((await response.json()) as { results?: unknown }).results;
  } catch {
    return null;
  }
}

export async function findTrackMedia(
  pin: Pick<TrackPin, "title" | "artist">,
  fetcher: typeof fetch = fetch,
): Promise<TrackMedia | null> {
  return pickMatch(await search(`${pin.title} ${pin.artist}`, 10, fetcher), pin);
}

export type SongChoice = { title: string; artist: string; artworkUrl?: string };

/** Songs to choose from while someone types. Null means the search is unavailable, not that nothing matched. */
export async function searchSongs(term: string, fetcher: typeof fetch = fetch): Promise<SongChoice[] | null> {
  const results = await search(term, 12, fetcher);
  if (!Array.isArray(results)) return null;
  const seen = new Set<string>();
  const songs: SongChoice[] = [];
  for (const { trackName: title, artistName: artist, artworkUrl100 } of results as SearchResult[]) {
    if (typeof title !== "string" || typeof artist !== "string") continue;
    const key = `${normalize(title)}|${normalize(artist)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    songs.push({ title, artist, artworkUrl: appleUrl(artworkUrl100, /^is\d-ssl\.mzstatic\.com$/) });
  }
  return songs.slice(0, 6);
}
