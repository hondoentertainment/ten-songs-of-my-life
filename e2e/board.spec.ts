import { expect, test, type Page } from "@playwright/test";
import { chapters } from "../src/data/chapters";

/** Stands in for the song lookup, so these tests never call Apple. */
async function mockTracks(page: Page, found: boolean) {
  await page.route("**/api/tracks/*", (route) => {
    const group = route.request().url().split("/").pop();
    const chapter = chapters.find((c) => c.id === group);
    const pins = chapter ? [chapter.seed, ...chapter.pins] : chapters.map((c) => c.seed);
    const media = {
      artworkUrl: "https://is1-ssl.mzstatic.com/image/600x600bb.jpg",
      previewUrl: "https://audio-ssl.itunes.apple.com/p.m4a",
      appleMusicUrl: "https://music.apple.com/us/album/x/1?i=2",
    };
    return route.fulfill({ json: { tracks: pins.map(() => (found ? media : null)) } });
  });
  await page.route("**/_next/image**", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>' }),
  );
}

test("home leads to every chapter, and each one opens", async ({ page, request }) => {
  await mockTracks(page, false);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  for (const chapter of chapters) {
    await expect(page.locator(`a[href="/songs/${chapter.id}"]`).first()).toBeAttached();
    expect((await request.get(`/songs/${chapter.id}`)).ok()).toBe(true);
  }
  expect((await request.get("/songs/not-a-chapter")).status()).toBe(404);
  expect((await request.get("/api/tracks/not-a-chapter")).status()).toBe(404);
  expect(errors).toEqual([]);
});

test("a found song shows its cover and preview, and the dialog holds focus", async ({ page }) => {
  await mockTracks(page, true);
  const chapter = chapters[0];
  await page.goto(`/songs/${chapter.id}`);
  const pin = page.locator("button.masonry-item").first();
  await expect(pin.locator("img")).toHaveAttribute("src", /mzstatic/);
  await pin.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("iframe, audio").first()).toBeAttached();
  await expect(dialog.getByRole("link", { name: "Apple Music" })).toHaveAttribute("href", /music\.apple\.com\/us\/album/);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(pin).toBeFocused();
});

test("a song with no match keeps the drawn cover and still links out", async ({ page }) => {
  await mockTracks(page, false);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/songs/${chapters[0].id}`);
  const pin = page.locator("button.masonry-item").first();
  await expect(pin.locator("img")).toHaveAttribute("src", /^data:image\/svg/);
  await pin.click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Spotify" })).toHaveAttribute("href", /open\.spotify\.com/);
  await expect(page.locator("audio")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
