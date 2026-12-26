import { expect, test } from "vitest";
import { hasWords, normalise } from "./normalise";

test("masks user names and links", () => {
  expect(normalise("@joshua look at https://example.com/a?b=1 now")).toBe("@user look at http now");
});

test("leaves ordinary text alone", () => {
  expect(normalise("Email me at 5pm, thanks!")).toBe("Email me at 5pm, thanks!");
});

test("counts letters in any alphabet as words, but not figures or emoji", () => {
  expect(hasWords("ok 👍")).toBe(true);
  expect(hasWords("Спасибо")).toBe(true);
  expect(hasWords("👍 10/10!")).toBe(false);
});

test("does not count a user name or a link as words", () => {
  expect(hasWords("@joshua https://example.com/great-news")).toBe(false);
  expect(hasWords("Look: https://example.com")).toBe(true);
});
