import { findTrackMedia } from "@/lib/itunes";
import { LIMITS } from "@/lib/nine";

/** Cover and preview for one song on a visitor's board. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const title = (params.get("title") ?? "").trim().slice(0, LIMITS.title);
  const artist = (params.get("artist") ?? "").trim().slice(0, LIMITS.artist);
  if (!title || !artist) return Response.json({ error: "Give a title and an artist" }, { status: 400 });
  const media = await findTrackMedia({ title, artist });
  return Response.json({ media }, { headers: { "Cache-Control": `public, s-maxage=${media ? 86400 : 300}` } });
}
