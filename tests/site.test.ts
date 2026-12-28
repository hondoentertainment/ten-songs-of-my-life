import assert from "node:assert/strict";
import { test } from "node:test";
import { chapters } from "../src/data/chapters";
import { findTrackMedia, pickMatch } from "../src/lib/itunes";
import { appleMusicTrackUrl, spotifyTrackUrl } from "../src/lib/listen-links";
import { siteUrl } from "../src/lib/site";

const result = (trackName: string, artistName: string, extra = {}) => ({
  trackName,
  artistName,
  artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/a/100x100bb.jpg",
  previewUrl: "https://audio-ssl.itunes.apple.com/p.m4a",
  trackViewUrl: "https://music.apple.com/us/album/x/1?i=2",
  ...extra,
});

test("nine complete chapters, numbered in order, with no repeated song", () => {
  assert.equal(chapters.length, 9);
  assert.equal(new Set(chapters.map((c) => c.id)).size, 9);
  chapters.forEach((c, i) => {
    assert.equal(c.number, i + 1);
    assert.ok(c.stage && c.mood && c.title && c.story && c.pins.length);
  });
  const songs = chapters.flatMap((c) => [c.seed, ...c.pins]).map((p) => `${p.title}|${p.artist}`.toLowerCase());
  assert.equal(new Set(songs).size, songs.length);
});

test("matching ignores spelling details but never swaps in another act or version", () => {
  const pin = { title: "Here Comes the Sun", artist: "The Beatles" };
  const media = pickMatch(
    [result("Here Comes the Sun", "Karaoke Kings"), result("Here Comes the Sun (Live)", "The Beatles"), result("Here Comes the Sun - 2019 Mix", "The Beatles")],
    pin,
  );
  assert.equal(media, null);
  assert.ok(pickMatch([result("Here Comes the Sun (Remastered 2009)", "The Beatles")], pin));
  assert.ok(pickMatch([result("Here Comes the Sun (2009 Remaster)", "The Beatles")], pin));
  assert.ok(pickMatch([result("Cant Hold Us (feat. Ray Dalton)", "Macklemore & Ryan Lewis")], { title: "Can't Hold Us", artist: "Macklemore & Ryan Lewis" }));
  assert.ok(pickMatch([result("Die With A Smile", "Lady Gaga and Bruno Mars")], { title: "Die With A Smile", artist: "Lady Gaga & Bruno Mars" }));
  assert.equal(pickMatch([result("Home", "Edward")], { title: "Home", artist: "Edwards" }), null);
});

test("only Apple addresses are accepted, and covers are asked for at full size", () => {
  const pin = { title: "Ivy", artist: "Frank Ocean" };
  assert.match(pickMatch([result("Ivy", "Frank Ocean")], pin)!.artworkUrl, /\/600x600bb\.jpg$/);
  assert.equal(pickMatch([result("Ivy", "Frank Ocean", { artworkUrl100: "https://evil.example/100x100bb.jpg" })], pin), null);
  const odd = pickMatch([result("Ivy", "Frank Ocean", { previewUrl: "http://x.apple.com/a", trackViewUrl: "javascript:1" })], pin)!;
  assert.equal(odd.previewUrl, undefined);
  assert.equal(odd.appleMusicUrl, undefined);
});

test("a failed lookup leaves the drawn cover", async () => {
  const pin = chapters[0].seed;
  const reply = (response: Response | Error) => (async () => {
    if (response instanceof Error) throw response;
    return response;
  }) as typeof fetch;
  assert.equal(await findTrackMedia(pin, reply(new Response("busy", { status: 403 }))), null);
  assert.equal(await findTrackMedia(pin, reply(new Response("not json"))), null);
  assert.equal(await findTrackMedia(pin, reply(new Error("offline"))), null);
  assert.ok(await findTrackMedia(pin, reply(Response.json({ results: [result(pin.title, pin.artist)] }))));
});

test("listen links search until a song has its own address", () => {
  const pin = { title: "What's Up?", artist: "A & B" };
  assert.equal(spotifyTrackUrl(pin), "https://open.spotify.com/search/What's%20Up%3F%20A%20%26%20B");
  assert.equal(spotifyTrackUrl({ ...pin, spotifyId: "1" }), "https://open.spotify.com/track/1");
  assert.equal(appleMusicTrackUrl({ ...pin, appleMusicUrl: "https://music.apple.com/x" }), "https://music.apple.com/x");
});

test("the site address falls back to the production host", () => {
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://a.com/" }), "https://a.com");
  assert.equal(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "b.vercel.app" }), "https://b.vercel.app");
  assert.equal(siteUrl({}), "http://localhost:3000");
});
