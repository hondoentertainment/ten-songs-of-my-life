import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { searchSongs } from "../src/lib/itunes";
import { LIMITS, STAGES, decodeNine, emptyNine, encodeNine, parseNine } from "../src/lib/nine";
import { wrapText } from "../src/lib/poster";

const board = () => {
  const nine = emptyNine();
  nine.name = "Zoë";
  nine.songs[0] = { stage: "Első évek 🎈", title: "Don’t Stop", artist: "Fleetwood Mac", story: "Line one\nline <b>two</b>" };
  return nine;
};

test("a board survives its share link exactly", async () => {
  const packed = await encodeNine(board());
  assert.match(packed, /^[\w-]+$/);
  assert.deepEqual(await decodeNine(packed), board());
});

test("a full board makes a link chat apps can carry", async () => {
  const nine = board();
  nine.songs = nine.songs.map((s, i) => ({ ...s, title: `Song number ${i}`, artist: `Artist ${i}`, story: `Why song ${i} mattered that year, in one honest sentence.` }));
  assert.ok((await encodeNine(nine)).length < 1500);
});

test("cut, empty and oversized links are refused", async () => {
  const packed = await encodeNine(board());
  assert.equal(await decodeNine(packed.slice(0, 40)), null);
  assert.equal(await decodeNine(""), null);
  assert.equal(await decodeNine("%%%"), null);
  assert.equal(await decodeNine(await encodeNine(emptyNine())), null);
  const bomb = JSON.stringify(["", ["Teens", "Song", "Artist", "a".repeat(2_000_000)]]);
  assert.equal(await decodeNine(deflateRawSync(bomb).toString("base64url")), null);
});

test("stored data is cleaned to nine text fields of a safe length", () => {
  const nine = parseNine({ name: 4, songs: [{ title: "x".repeat(999), artist: {} }, null, ...Array(20).fill({ title: "y" })] });
  assert.equal(nine?.songs.length, 9);
  assert.equal(nine?.name, "");
  assert.equal(nine?.songs[0].title.length, LIMITS.title);
  assert.equal(nine?.songs[0].artist, "");
  assert.equal(nine?.songs[1].stage, STAGES[1]);
  assert.equal(parseNine("nope"), null);
});

test("song search lists each song once and tells failure from no match", async () => {
  const hit = { trackName: "Home", artistName: "A", artworkUrl100: "https://evil.example/x.jpg" };
  const reply = (body: unknown, status = 200) => (async () => Response.json(body, { status })) as typeof fetch;
  assert.deepEqual(await searchSongs("home", reply({ results: [hit, hit, { trackName: 3 }] })), [{ title: "Home", artist: "A", artworkUrl: undefined }]);
  assert.deepEqual(await searchSongs("home", reply({ results: [] })), []);
  assert.equal(await searchSongs("home", reply({}, 403)), null);
});

test("poster text wraps and is cut to fit", () => {
  const fits = (line: string) => line.length <= 10;
  assert.deepEqual(wrapText("one two three four", fits, 3), ["one two", "three four"]);
  const cut = wrapText("one two three four five six", fits, 2);
  assert.equal(cut.length, 2);
  assert.ok(cut.every(fits) && cut[1].endsWith("…"));
  assert.ok(wrapText("supercalifragilistic", fits, 1).every(fits));
});
