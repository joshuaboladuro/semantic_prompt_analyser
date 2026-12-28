import { expect, test } from "vitest";
import { drawEvenly, seededRandom, toQuestion } from "./pick";
import { likelyRange, scoreRun } from "./score";

const MODEL = {
  id: "maker/model",
  name: "Model",
  maker: "Maker",
  openWeights: true,
  inputPrice: 1,
  outputPrice: 2,
};

test("draws the same items for the same seed, as many from each group", () => {
  const items = [..."aaaaaaaabbb"].map((group, index) => ({ group, index }));
  const draw = () => drawEvenly(items, ({ group }) => group, 6, seededRandom(1));

  expect(draw()).toEqual(draw());
  expect(draw().filter(({ group }) => group === "b")).toHaveLength(3);
  expect(new Set(draw()).size).toBe(6);
});

test("takes more from the other groups when one runs out", () => {
  const drawn = drawEvenly([..."aaaab"], (item) => item, 4, seededRandom(1));
  expect(drawn.sort()).toEqual(["a", "a", "a", "b"]);
});

test("says so when there are too few items", () => {
  expect(() => drawEvenly(["a"], (item) => item, 2, seededRandom(1))).toThrow("only 1 of 2");
});

test("keeps track of the right option when they are mixed", () => {
  const random = seededRandom(3);
  const draft = { text: "Hi", question: "What?", options: ["right", "wrong", "also wrong"] };
  const answers = Array.from({ length: 30 }, () => toQuestion("Skill", draft, random)).map(
    ({ options, answer }) => {
      expect(options["ABC".indexOf(answer)]).toBe("right");
      return answer;
    },
  );
  expect(new Set(answers).size).toBe(3);
});

test("marks a run by skill, with refusals and missing letters as wrong", () => {
  const run = {
    model: MODEL.id,
    letters: "AB!C",
    medianMilliseconds: 100,
    inputTokens: 1_000_000,
    outputTokens: 500_000,
  };
  const score = scoreRun(run, MODEL, "ABAA", ["First", "Second"]);

  expect(score).toMatchObject({ right: 0.5, bySkill: [1, 0], refused: 1, dollars: 0.5 });
});

test("gives a range that matches a known Wilson interval", () => {
  const [low, high] = likelyRange(81, 263);
  expect(low).toBeCloseTo(0.2553, 3);
  expect(high).toBeCloseTo(0.3662, 3);
  expect(likelyRange(10, 10)[1]).toBeCloseTo(1, 10);
});
