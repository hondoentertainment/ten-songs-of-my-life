import { ACCENTS, boardTitle, isFilled, type Nine } from "@/lib/nine";

/** Splits text into lines that fit, ending with an ellipsis when there are too many. */
export function wrapText(text: string, fits: (line: string) => boolean, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || fits(next)) {
      line = next;
      continue;
    }
    lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, maxLines).map((l) => {
    let cut = l;
    while (cut.length > 1 && !fits(cut)) cut = `${cut.slice(0, -2)}…`;
    return cut;
  });
  if (lines.length > maxLines) {
    let last = `${shown[maxLines - 1]}…`;
    while (last.length > 2 && !fits(last)) last = `${last.slice(0, -2)}…`;
    shown[maxLines - 1] = last;
  }
  return shown;
}

/** Draws a 1080 by 1350 picture, sized for a phone post. No album art, which is not ours to copy. */
export async function drawPoster(nine: Nine, address: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const g = canvas.getContext("2d");
  if (!g) return null;
  await document.fonts.ready;
  const styles = getComputedStyle(document.body);
  const display = styles.getPropertyValue("--font-display") || "Georgia";
  const body = styles.getPropertyValue("--font-body") || "sans-serif";
  const fit = (width: number) => (line: string) => g.measureText(line).width <= width;

  g.fillStyle = "#0c0a09";
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#f5efe6";
  g.font = `64px ${display}`;
  wrapText(boardTitle(nine), fit(960), 1).forEach((line) => g.fillText(line, 60, 118));

  nine.songs.forEach((song, i) => {
    const x = 60 + (i % 3) * 325;
    const y = 170 + Math.floor(i / 3) * 370;
    g.fillStyle = ACCENTS[i];
    g.fillRect(x, y, 310, 355);
    g.fillStyle = "rgba(12,10,9,.62)";
    g.fillRect(x, y, 310, 355);
    g.fillStyle = ACCENTS[i];
    g.fillRect(x, y, 310, 8);
    g.fillStyle = "#f5efe6";
    g.font = `22px ${body}`;
    g.fillText(wrapText(`${i + 1}. ${song.stage}`, fit(270), 1)[0] ?? "", x + 20, y + 50);
    if (!isFilled(song)) return;
    g.font = `38px ${display}`;
    const title = wrapText(song.title, fit(270), 4);
    title.forEach((line, n) => g.fillText(line, x + 20, y + 118 + n * 44));
    g.font = `24px ${body}`;
    g.fillStyle = "rgba(245,239,230,.8)";
    wrapText(song.artist, fit(270), 2).forEach((line, n) => g.fillText(line, x + 20, y + 128 + title.length * 44 + n * 30));
  });

  g.fillStyle = "rgba(245,239,230,.6)";
  g.font = `24px ${body}`;
  g.fillText(address, 60, 1318);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
