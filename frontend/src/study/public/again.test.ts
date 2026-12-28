import { expect, test } from "vitest";
import again from "./again.json";
import summary from "./again-summary.json";
import { letterBefore, moveOptions, pickAgain, summariseAgain } from "./again";
import results from "./results.json";

test("moves every option, and keeps track of the right one", () => {
  const question = { skill: "Skill", text: "Hi", question: "What?", options: ["x", "y", "z"] };
  for (const answer of ["A", "B", "C"]) {
    const moved = moveOptions({ ...question, answer });
    expect(moved.options).toEqual(["y", "z", "x"]);
    expect(moved.answer).not.toBe(answer);
    expect(letterBefore(moved.answer, 3)).toBe(answer);
  }
  expect(moveOptions({ ...question, options: ["x", "y"], answer: "A" }).answer).toBe("B");
  expect(letterBefore("B", 2)).toBe("A");
  expect(letterBefore("-", 3)).toBe("-");
});

test("takes the same number from each skill", () => {
  const items = Array.from({ length: 1000 }, (_, index) => index);
  const picked = pickAgain(items, 2);
  expect(picked).toHaveLength(400);
  expect(picked[200]).toBe(500);
});

test("asked the same questions both times, and has a summary that matches the letters", () => {
  const answers = pickAgain(Array.from(results.answers), results.skills.length);
  const before = Array.from(again.answers).map((letter, index) =>
    letterBefore(letter, Number(again.options[index])),
  );
  expect(before).toEqual(answers);
  for (const { letters } of again.runs) expect(letters).toMatch(/^[ABC!-]+$/);
  expect(summariseAgain(results, again)).toEqual(summary.scores);
});
