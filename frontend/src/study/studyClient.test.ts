import { expect, test } from "vitest";
import { readLetter } from "../../scripts/studyClient.mjs";

const EMOJIS = ["\u2764", "\u{1F525}", "\u2600"];

test("reads the letter a reply settles on", () => {
  expect(readLetter("B", EMOJIS)).toBe("B");
  expect(readLetter("<think>A or C?</think>The answer is C.", EMOJIS)).toBe("C");
});

test("takes an option in place of its letter", () => {
  expect(readLetter("\u{1F525}", EMOJIS)).toBe("B");
  expect(readLetter("\u2764\uFE0F", EMOJIS)).toBe("A");
});

test("marks a reply with neither as no answer", () => {
  expect(readLetter("I am not sure", EMOJIS)).toBe("-");
  expect(readLetter("", EMOJIS)).toBe("-");
});
