import { expect, test } from "vitest";
import { withoutLongDashes } from "./plainDashes";

test.each([
  ["It takes longer — nearly three weeks — and", "It takes longer, nearly three weeks, and"],
  ["late—again", "late, again"],
  ["late —— again", "late, again"],
  ["slow – and rude", "slow, and rude"],
  ["It was late. — Nobody said why", "It was late. Nobody said why"],
  ['They wrote "late" — twice', 'They wrote "late", twice'],
  ['Try "Running late — all well?"', 'Try "Running late, all well?"'],
  ["It reads 60% negative – and rude", "It reads 60% negative, and rude"],
  ["It came at 9am — 5 minutes late", "It came at 9am, 5 minutes late"],
  ["In 2024 — 12 complaints", "In 2024, 12 complaints"],
  ["It was late —\nand cold", "It was late,\nand cold"],
  ["It was late —", "It was late"],
  ["late\u00a0— again\u202f—\u202fsorry", "late, again, sorry"],
  ["\u00a0— late", "\u00a0- late"],
  ["— late\n— broken", "- late\n- broken"],
  ["| late | — |", "| late | - |"],
])("writes %j without long dashes", (text, plain) => {
  expect(withoutLongDashes(text, [])).toBe(plain);
});

test.each([
  'The message says "late — again".',
  "The message says “late — again.”",
  'It says "It came late — ag..." and more',
  "Run `a — b`",
  "10—20 days",
  "10 – 20 days",
  "£10 – £20 a night",
  "from 60% – 70%",
  "60%—70%",
  "Open 9am – 5pm",
  "Open 9 am – 5 pm",
  "from 60\u00a0%\u00a0–\u00a070\u00a0%",
  "A score of –0.5",
  "2024–2026",
  "- late\n- broken",
  "A well-known fault",
])("leaves %j alone", (text) => {
  expect(withoutLongDashes(text, ["It came late — again."])).toBe(text);
});
