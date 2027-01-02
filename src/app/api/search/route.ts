import { searchSongs } from "@/lib/itunes";

export async function GET(request: Request) {
  const term = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 100);
  if (term.length < 2) return Response.json({ error: "Type at least two letters" }, { status: 400 });
  const songs = await searchSongs(term);
  if (!songs) return Response.json({ error: "Song search is unavailable" }, { status: 503 });
  return Response.json({ songs }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
}
