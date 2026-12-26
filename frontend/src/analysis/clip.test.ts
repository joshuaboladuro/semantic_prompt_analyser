import { expect, test } from "vitest";
import { clip } from "./clip";

test("keeps a text that already fits", () => {
  expect(clip("Loved it 😍", 11)).toBe("Loved it 😍");
});

test("cuts a longer text", () => {
  expect(clip("Loved it", 5)).toBe("Loved");
});

test("leaves out an emoji that only half fits", () => {
  expect(clip("Loved it 😍", 10)).toBe("Loved it ");
});
