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

export async function findTrackMedia(pin: TrackPin, fetcher: typeof fetch = fetch): Promise<TrackMedia | null> {
  const query = new URLSearchParams({ term: `${pin.title} ${pin.artist}`, media: "music", entity: "song", country: "US", limit: "10" });
  try {
    const response = await fetcher(`https://itunes.apple.com/search?${query}`, {
      next: { revalidate: THIRTY_DAYS },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return pickMatch(((await response.json()) as { results?: unknown }).results, pin);
  } catch {
    return null;
  }
}
