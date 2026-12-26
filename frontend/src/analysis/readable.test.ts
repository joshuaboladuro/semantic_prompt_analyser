import { expect, test } from "vitest";
import { readable } from "./readable";

test("turns styled letters into plain ones", () => {
  expect(readable("𝗟𝗼𝘃𝗲 it, 𝘵𝘩𝘢𝘯𝘬𝘴")).toBe("Love it, thanks");
  // Italic h and script B sit outside the main block.
  expect(readable("𝑤ℎ𝑦 ℬ𝒶𝒹")).toBe("why Bad");
  expect(readable("ＡＷＦＵＬ！")).toBe("AWFUL!");
});

test("splits the joined letters in text copied from a PDF", () => {
  expect(readable("ﬁne staﬀ, diﬃcult oﬃce")).toBe("fine staff, difficult office");
});

test("puts spaces around emoji that touch a word", () => {
  expect(readable("This is awful😡")).toBe("This is awful 😡 ");
  expect(readable("love❤️it")).toBe("love ❤️ it");
  expect(readable("late⏰")).toBe("late ⏰ ");
});

test("keeps a run of emoji and their modifiers together", () => {
  expect(readable("ours👨‍👩‍👧👍🏽now")).toBe("ours 👨‍👩‍👧👍🏽 now");
});

test("puts spaces around bullets and arrows", () => {
  expect(readable("►Great")).toBe(" ► Great");
  expect(readable("good→bad")).toBe("good → bad");
});

test("keeps a number in a box or a circle apart from the word it touches", () => {
  expect(readable("1️⃣Slow")).toBe("1\uFE0F \u20E3 Slow");
  expect(readable("①Slow")).toBe(" ① Slow");
  expect(readable("∙Slow")).toBe(" ∙ Slow");
});

test("leaves accents, signs and other alphabets alone", () => {
  expect(readable("Café… £5 ½ off™ Спасибо")).toBe("Café… £5 ½ off™ Спасибо");
});
