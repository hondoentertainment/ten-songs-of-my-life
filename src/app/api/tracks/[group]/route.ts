import { chapters, getChapter } from "@/data/chapters";
import { findTrackMedia } from "@/lib/itunes";

/**
 * Artwork and previews for one board, in pin order. "seeds" is the home board.
 * Only songs already in the site can be looked up.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  const chapter = getChapter(group);
  const pins = group === "seeds" ? chapters.map((c) => c.seed) : chapter && [chapter.seed, ...chapter.pins];
  if (!pins) return Response.json({ error: "No such board" }, { status: 404 });

  const tracks = await Promise.all(pins.map((pin) => findTrackMedia(pin)));
  // Try again soon when something is missing, since the search service limits busy callers.
  const seconds = tracks.every(Boolean) ? 86400 : 300;
  return Response.json({ tracks }, { headers: { "Cache-Control": `public, s-maxage=${seconds}, stale-while-revalidate=86400` } });
}
