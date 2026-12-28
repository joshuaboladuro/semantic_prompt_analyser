import { expect, test } from "vitest";
import { withoutLongDashes } from "./plainDashes";

test.each([
  ["It takes longer — nearly three weeks — and", "It takes longer, nearly three weeks, and"],
  ["late—again", "late, again"],
  ["slow – and rude", "slow, and rude"],
  ["It was late. — Nobody said why", "It was late. Nobody said why"],
  ['They wrote "late" — twice', 'They wrote "late", twice'],
])("writes %s without long dashes", (text, plain) => {
  expect(withoutLongDashes(text)).toBe(plain);
});

test.each([
  'The message says "late — again".',
  "The message says “late — again”.",
  "Run `a — b`",
  "10—20 days",
  "A score of –0.5",
  "2024–2026",
  "| — | — |",
  "- late\n- broken",
  "— Sam",
])("leaves %s alone", (text) => {
  expect(withoutLongDashes(text)).toBe(text);
});
