import { costInDollars, type Model } from "@/agent/models";
import type { Question } from "../study";

export interface PublicRun {
  model: string;
  /** One letter for each question, or a mark for a reply without one. */
  letters: string;
  medianMilliseconds: number;
  inputTokens: number;
  outputTokens: number;
}

export interface PublicScore {
  model: Model;
  /** The share right, from 0 to 1. */
  right: number;
  /** The range the share would likely fall in with other questions like these. */
  range: [number, number];
  /** The share right for each skill, in the order of the skills. */
  bySkill: number[];
  medianMilliseconds: number;
  /** The average cost of one answer. */
  dollars: number;
  /** Questions the provider's filter turned away. They count as wrong. */
  refused: number;
}

const Z_95 = 1.96;

/** The 95% Wilson interval, which stays between 0 and 1 even for a score near the top. */
export function likelyRange(right: number, asked: number): [number, number] {
  const share = right / asked;
  const spread = Z_95 ** 2 / asked;
  const middle = share + spread / 2;
  const reach = Z_95 * Math.sqrt((share * (1 - share)) / asked + spread / (4 * asked));
  return [(middle - reach) / (1 + spread), (middle + reach) / (1 + spread)];
}

/** Marks one run against the right answers, which come skill by skill in equal numbers. */
export function scoreRun(
  run: PublicRun,
  model: Model,
  answers: string,
  skills: string[],
): PublicScore {
  const perSkill = answers.length / skills.length;
  const rightIn = (from: number, to: number) =>
    Array.from(answers.slice(from, to)).filter(
      (answer, index) => run.letters[from + index] === answer,
    ).length;
  const right = rightIn(0, answers.length);
  return {
    model,
    right: right / answers.length,
    range: likelyRange(right, answers.length),
    bySkill: skills.map((_, i) => rightIn(i * perSkill, (i + 1) * perSkill) / perSkill),
    medianMilliseconds: run.medianMilliseconds,
    dollars:
      costInDollars(model, { input: run.inputTokens, output: run.outputTokens }) / answers.length,
    refused: Array.from(run.letters).filter((letter) => letter === "!").length,
  };
}

export const answerKey = (questions: Question[]) =>
  questions.map(({ answer }) => answer).join("");
