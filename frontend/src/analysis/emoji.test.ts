import { expect, test } from "vitest";
import { hasEmoji, hasWords } from "./emoji";

test("knows emoji from other symbols", () => {
  expect(hasEmoji("Great ⭐")).toBe(true);
  expect(hasEmoji("Late again ⏰")).toBe(true);
  expect(hasEmoji("£5 © 2026, 100% → #1 ► new")).toBe(false);
});

test("counts letters in any alphabet as words, but not figures or emoji", () => {
  expect(hasWords("ok 👍")).toBe(true);
  expect(hasWords("Спасибо")).toBe(true);
  expect(hasWords("👍 10/10!")).toBe(false);
});
