import { expect, test, type Page } from "@playwright/test";

const MESSAGES = [
  { text: "Absolutely loved it, best meal in years.", label: "positive" },
  { text: "The parcel is due on Tuesday.", label: "neutral" },
  { text: "Third time it broke. I want my money back.", label: "negative" },
  { text: "This is awful😡", label: "negative" },
];

function readShares(result: string): number[] {
  return ["Positive", "Neutral", "Negative"].map((label) =>
    Number(result.match(new RegExp(`${label}\\s*(\\d+\\.\\d)%`))?.[1]),
  );
}

async function openTab(page: Page, name: string) {
  await page.getByRole("tab", { name }).click();
  return page.getByRole("tabpanel", { name });
}

test("scores each message with three shares that add up to 100", async ({ page }) => {
  await page.goto("/");
  const result = page.getByLabel("Result", { exact: true });

  for (const { text, label } of MESSAGES) {
    await page.getByLabel("Text to analyse").fill(text);
    await expect(result).toContainText(`Reads ${label}`);
    const total = readShares(await result.innerText()).reduce((sum, share) => sum + share, 0);
    expect(total).toBeCloseTo(100, 5);
  }
});

test("keeps every letter when text arrives as a burst of key presses", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Text to analyse");
  await expect(box).not.toHaveValue("");
  await box.fill("");

  const message = "Dictation tools type far faster than people do. ".repeat(4);
  await page.evaluate((letters) => {
    for (const letter of letters) document.execCommand("insertText", false, letter);
  }, message);

  await expect(box).toHaveValue(message);
});

test("copies a link when the browser refuses the clipboard API", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await page.goto("/");
  const box = page.getByLabel("Text to analyse");
  await box.fill("Lovely");

  await page.getByRole("button", { name: "Copy link to this result" }).click();
  await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();

  await box.press("ControlOrMeta+a");
  await box.press("ControlOrMeta+v");
  await expect(box).toHaveValue(/#text=Lovely$/);
});

test("opens Batch on the example messages, already scored", async ({ page }) => {
  await page.goto("/");
  const batch = await openTab(page, "Batch");

  await expect(batch.getByRole("row").nth(10)).toContainText("%");
});

test("loads the example messages into the library's database", async ({ page }) => {
  await page.goto("/");
  const lab = await openTab(page, "Model lab");

  await lab.getByRole("button", { name: "Examples" }).click();

  await expect(lab).toContainText("30 passages");
});

/** Scores a CSV of dated reviews and returns the chart drawn from it. */
async function chartOverTime(page: Page, days: string[]) {
  await page.goto("/");
  const batch = await openTab(page, "Batch");

  // The examples are scored first, and a file cannot be added until that is done.
  await expect(batch.getByRole("row").nth(10)).toContainText("%");
  await batch.locator("input[type=file]").setInputFiles({
    name: "reviews.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(["date,review", ...days.map((day) => `${day},Loved it`)].join("\n")),
  });
  await batch.getByRole("button", { name: `Analyse ${days.length} messages` }).click();
  const chart = batch.getByRole("group", { name: "Chart over time" });
  await expect(chart).toBeVisible();
  return chart;
}

test("keeps a long chart over time inside the page", async ({ page }) => {
  await chartOverTime(page, ["2026-10-05", "2026-10-14"]);

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("keeps the names of the months apart", async ({ page }) => {
  const chart = await chartOverTime(page, ["2026-01-05", "2026-09-14"]);

  const names = await chart.getByText(/^\w+ 2026$/).all();
  const boxes = await Promise.all(names.map((name) => name.boundingBox()));
  expect(boxes).toHaveLength(9);
  boxes.slice(1).forEach((box, position) => {
    const before = boxes[position]!;
    expect(before.x + before.width).toBeLessThan(box!.x);
  });
});

for (const model of ["is downloading", "could not load"]) {
  test(`keeps the header inside a narrow phone while the model ${model}`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "One engine is enough for the width of a line of text.");
    await page.setViewportSize({ width: 320, height: 640 });
    // A request that is never answered keeps the page downloading.
    await page.route("**/models/sentiment/**/*.onnx", (route) =>
      model === "could not load" ? route.abort() : undefined,
    );
    await page.goto("/");
    const status = page.getByRole("banner").getByText(/Downloading|try again/);
    await expect(status).toBeAttached();

    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth).toBeLessThanOrEqual(320);
    if (model === "could not load") {
      const message = await page.getByRole("banner").getByRole("alert").boundingBox();
      expect(message!.y).toBeGreaterThanOrEqual(0);
    }
  });
}

test("tells browsers not to guess file types or let other sites frame the page", async ({
  request,
}) => {
  const headers = (await request.get("/")).headers();

  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toBe("frame-ancestors 'self'");
});

test("keeps an edit made in Search while Chat is reading the messages", async ({ page }) => {
  await page.goto("/");
  const search = await openTab(page, "Search");
  await expect(search).toContainText("12 messages ready");
  const box = search.getByLabel("Messages to search");
  await box.fill(Array.from({ length: 400 }, (_, i) => `Message ${i} about a lamp`).join("\n"));

  const chat = await openTab(page, "Chat");
  await chat.getByRole("button", { name: "Summarise the themes" }).click();
  await openTab(page, "Search");
  await box.fill("My own message");
  await openTab(page, "Chat");

  // The reading has to end before the box can show whether it was written over.
  await expect(chat).toContainText("Summarise the main themes");
  await expect(chat).not.toContainText("Reading the messages");
  await openTab(page, "Search");
  await expect(box).toHaveValue("My own message");
});

test("wraps a message the AI puts in a code block on a phone", async ({ page }) => {
  const rewrite = "Thank you for waiting. Your parcel is on its way and should arrive on Tuesday.";
  await page.route("**/api/agent", (route) =>
    route.fulfill({
      json:
        route.request().method() === "GET"
          ? { status: "ready" }
          : {
              status: "ok",
              stopReason: "end_turn",
              visitorCallsLeft: 29,
              content: [{ type: "text", text: `Try this:\n\n\`\`\`\n${rewrite}\n\`\`\`` }],
            },
    }),
  );
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const chat = await openTab(page, "Chat");
  await chat.getByLabel("What to ask the AI").fill("Write a kinder reply");
  await chat.getByRole("button", { name: "Ask", exact: true }).click();

  await expect(chat.getByRole("code")).toHaveText(rewrite);
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(390);
});

test("shows the video on a page of its own", async ({ page, request }) => {
  await page.goto("/demo");
  await expect(page).toHaveTitle("Semantic Prompt Analyser: the full tour");
  const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(width).toBeLessThanOrEqual(0);

  // Phones ask for a video in parts, and Safari will not play one that comes back whole.
  const source = await page.locator("video source").getAttribute("src");
  const part = await request.get(source!, { headers: { range: "bytes=0-99" } });
  expect(part.status()).toBe(206);
  expect(part.headers()["content-type"]).toBe("video/mp4");

  await page.getByRole("link", { name: "Try it yourself" }).click();
  await expect(page.getByRole("tab", { name: "Message" })).toBeVisible();
});

test("survives the browser translating the page", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Text to analyse");
  await expect(page.getByLabel("Result", { exact: true })).toContainText("Reads");

  // Chrome swaps each piece of text for its own elements, unless the page asks it not to.
  await page.evaluate(() => {
    const swap = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      while (walker.nextNode()) texts.push(walker.currentNode as Text);
      for (const text of texts) {
        if (!text.data.trim() || text.parentElement?.closest("font, script, [translate=no]")) {
          continue;
        }
        const translated = document.createElement("font");
        translated.textContent = text.data;
        text.replaceWith(translated);
      }
    };
    swap();
    new MutationObserver(swap).observe(document.body, { childList: true, subtree: true });
  });

  for (const { text, label } of MESSAGES) {
    await box.fill(text);
    await expect(page.getByLabel("Result", { exact: true })).toContainText(`Reads ${label}`);
  }
  const compare = await openTab(page, "Compare");
  await expect(compare).toContainText("Same point?");
  await compare.getByRole("textbox").first().fill("This is terrible");
  await compare.getByRole("textbox").last().fill("This is not so good");
  await expect(compare).toContainText('Only the second version has a word like "not"');
});

test("keeps the charts and the chosen tab visible in high contrast", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium can switch high contrast on in a test.");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/");
  const batch = await openTab(page, "Batch");
  await expect(batch).toContainText("Over time");

  const colours = await batch
    .locator("li [aria-hidden] div:empty")
    .evaluateAll((bars) => [...new Set(bars.map((bar) => getComputedStyle(bar).backgroundColor))]);
  expect(colours).toHaveLength(3);

  const line = (name: string) =>
    page
      .getByRole("tab", { name })
      .evaluate((tab) => getComputedStyle(tab).getPropertyValue("border-bottom-color"));
  expect(await line("Batch")).not.toBe(await line("Search"));
});
