import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const TABS = ["Message", "Compare", "Batch", "Search", "Chat", "Model lab", "Study"];
const ANSWER =
  "## What stands out\n\nMost of the messages are **positive**, and [delivery](https://example.com) comes up most.\n\n| Theme | Messages | Share of the total |\n| --- | --- | --- |\n| Delivery and packaging problems | 4 | 33.3% |\n| Supercalifragilisticexpialidociouslylongword | 2 | 16.7% |\n\n1. One\n2. Two\n\n```\nsome code that is really quite long and should scroll inside its own box rather than the page itself\n```\n\n> Loved it";
for (const theme of ["light", "dark"] as const)
  for (const width of [320, 390, 683, 768, 1366, 1920]) {
    test(`${theme} ${width}`, async ({ page }) => {
      test.setTimeout(240_000);
      const bad: string[] = [];
      page.on("pageerror", (e) => bad.push("pageerror " + e.message));
      let turn = 0;
      await page.route("**/api/agent", (route) => {
        if (route.request().method() === "GET") return route.fulfill({ json: { status: "ready" } });
        turn += 1;
        return route.fulfill({
          json:
            turn === 1
              ? { status: "ok", stopReason: "tool_use", visitorCallsLeft: 29, content: [{ type: "tool_use", id: "a1", name: "classify", input: { text: "Loved it, but the delivery was late" } }] }
              : { status: "ok", stopReason: "end_turn", visitorCallsLeft: 28, content: [{ type: "text", text: ANSWER }] },
        });
      });
      await page.route("**/api/answer", (route) =>
        route.fulfill({ json: { status: "ok", answer: "Parcels arrive late [1] and boxes are crushed [2-3].\n\nAbout 57% of people asked for a refund.", milliseconds: 1234, dollars: 0.00012, tokens: 700, visitorCallsLeft: 27 } }),
      );
      await page.emulateMedia({ colorScheme: theme, reducedMotion: width === 390 ? "reduce" : "no-preference" });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(page.getByLabel("Result", { exact: true })).toContainText("admiration at");
      const check = async (name: string) => {
        await page.waitForTimeout(900);
        const wide = await page.evaluate(() => {
          const w = document.documentElement.clientWidth;
          if (document.documentElement.scrollWidth <= w) return null;
          return [...document.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > w + 1).slice(-3).map((e) => e.outerHTML.slice(0, 120));
        });
        if (wide) bad.push(`${name} runs off the side: ${wide.join(" | ")}`);
        await page.evaluate(axe);
        const found = await page.evaluate(async () => {
          // @ts-expect-error put on the page by the line above
          const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
          return r.violations.map((v: any) => `${v.id}: ${v.nodes.length} ${v.nodes[0].html.slice(0, 160)} ${v.nodes[0].failureSummary?.slice(0, 200)}`);
        });
        bad.push(...found.map((f: string) => `${name} ${f}`));
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${theme}-${width}-${name}.png`, fullPage: true });
      };
      for (const name of TABS) {
        await page.getByRole("tab", { name, exact: true }).click();
        const panel = page.getByRole("tabpanel", { name });
        if (name === "Compare") await expect(panel).toContainText("reads");
        if (name === "Batch") {
          await expect(panel.getByRole("row").nth(10)).toContainText("%");
          await panel.getByRole("button", { name: "Group similar messages" }).click();
          await expect(panel.getByRole("button", { name: "Group similar messages" })).toHaveCount(0);
        }
        if (name === "Search") await expect(panel).toContainText("Closest");
        if (name === "Chat") {
          await panel.getByRole("textbox").first().fill("How does this read?");
          await panel.getByRole("button", { name: "Ask", exact: true }).click();
          await expect(panel).toContainText("What stands out");
        }
        if (name === "Model lab") {
          await panel.getByRole("button", { name: "Examples" }).click();
          await expect(panel).toContainText("30 passages");
          await panel.getByLabel("Question for the models").fill("What goes wrong with deliveries?");
          await panel.getByRole("button", { name: "Race them" }).click();
          await expect(panel.getByText("asked for a refund").nth(2)).toBeVisible();
          await panel.getByRole("button", { name: /keep/i }).first().click();
        }
        // Every folded part opened, so it is checked as well.
        await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
        for (const more of await panel.locator("button[aria-expanded=false]").all()) await more.click({ timeout: 3000 }).catch(() => {});
        await check(name);
      }
      await page.goto("/demo");
      await check("demo");
      if (bad.length) console.log(`PROBLEMS ${test.info().project.name} ${theme} ${width}\n` + [...new Set(bad)].join("\n"));
      expect(bad).toEqual([]);
    });
  }
