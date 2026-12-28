import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const TABS = ["Message", "Compare", "Batch", "Search", "Chat", "Model lab", "Study"];
for (const theme of ["light", "dark"] as const)
  for (const width of [320, 390, 683, 768, 1366, 1920]) {
    test(`${theme} ${width}`, async ({ page }) => {
      test.setTimeout(150_000);
      const bad: string[] = [];
      page.on("pageerror", (e) => bad.push("pageerror " + e.message));
      await page.emulateMedia({ colorScheme: theme, reducedMotion: width === 390 ? "reduce" : "no-preference" });
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(page.getByLabel("Result", { exact: true })).toContainText("admiration at");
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
        if (name === "Model lab") {
          await panel.getByRole("button", { name: "Examples" }).click();
          await expect(panel).toContainText("30 passages");
        }
        // Every folded part opened, so it is checked as well.
        await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
        for (const more of await panel.locator("button[aria-expanded=false]").all()) await more.click({ timeout: 3000 }).catch(() => {});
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
        const dead = await page.evaluate(() => document.documentElement.scrollHeight);
        if (dead < 300) bad.push(`${name} looks empty`);
      }
      if (bad.length) console.log(`PROBLEMS ${test.info().project.name} ${theme} ${width}\n` + [...new Set(bad)].join("\n"));
      expect(bad).toEqual([]);
    });
  }
