import { expect, test } from "vitest";
import { hasEmoji } from "./emoji";

test("knows emoji from other symbols", () => {
  expect(hasEmoji("Great ⭐")).toBe(true);
  expect(hasEmoji("Late again ⏰")).toBe(true);
  expect(hasEmoji("£5 © 2026, 100% → #1 ► new")).toBe(false);
});
