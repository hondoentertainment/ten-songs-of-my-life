import { expect, test } from "@playwright/test";

test("make a board, share it, and open it as someone else", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const media = async (target: typeof context) => {
    await target.route("**/api/search?**", (r) => r.fulfill({ json: { songs: [{ title: "Dreams", artist: "Fleetwood Mac" }] } }));
    await target.route("**/api/track?**", (r) => r.fulfill({ json: { media: null } }));
  };
  await media(context);
  await page.goto("/");
  await page.getByRole("link", { name: "Make your own nine" }).click();
  await expect(page.getByRole("button", { name: "Copy share link" })).toBeDisabled();

  const first = page.getByRole("group", { name: "Song 1" });
  await first.getByLabel("Song", { exact: true }).fill("dreams");
  await first.getByRole("button", { name: "Find the song" }).click();
  await first.getByRole("button", { name: /Dreams/ }).click();
  await expect(first.getByLabel("Artist")).toHaveValue("Fleetwood Mac");
  await first.getByLabel("Why this one").fill("Dad’s truck, windows down.");
  await page.getByLabel(/Your name/).fill("Sam");
  await page.reload();
  await expect(first.getByLabel("Why this one")).toHaveValue("Dad’s truck, windows down.");
  await expect(page.getByText("1 of 9 chosen")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save as a picture" }).click();
  expect((await download).suggestedFilename()).toBe("nine-songs.png");

  await page.getByRole("button", { name: "Copy share link" }).click();
  await expect(page.getByText(/Link copied/)).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await media(other);
  const guest = await other.newPage();
  await guest.goto(link);
  await expect(guest.getByRole("heading", { level: 1 })).toHaveText("Sam’s nine songs");
  await expect(guest.getByText("Dad’s truck, windows down.")).toBeVisible();
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await guest.goto("about:blank");
  await guest.goto(link.slice(0, -30));
  await expect(guest.getByText("This link is not complete")).toBeVisible();
  await other.close();
});

test("search failing keeps what was typed", async ({ page }) => {
  await page.route("**/api/search?**", (r) => r.fulfill({ status: 503, json: {} }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/make");
  const first = page.getByRole("group", { name: "Song 1" });
  await first.getByLabel("Song", { exact: true }).fill("Obscure");
  await first.getByRole("button", { name: "Find the song" }).click();
  await expect(first.getByText(/Search isn’t working/)).toBeVisible();
  await expect(first.getByLabel("Song", { exact: true })).toHaveValue("Obscure");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
