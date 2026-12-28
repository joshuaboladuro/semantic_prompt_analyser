import { LETTERS, type Question } from "../study";
import type { PublicResults, PublicRun } from "./score";

/** How many questions of each skill are asked a second time. */
const PER_SKILL = 200;

/** The same question with every option one place up, and the first one last. */
export function moveOptions(question: Question): Question {
  const [first, ...rest] = question.options;
  const options = [...rest, first];
  const right = question.options[LETTERS.indexOf(question.answer)];
  return { ...question, options, answer: LETTERS[options.indexOf(right)] };
}

/** The first questions of each skill, which come in the same order every time. */
export function pickAgain<T>(items: T[], skills: number): T[] {
  const perSkill = items.length / skills;
  return items.filter((_, index) => index % perSkill < PER_SKILL);
}

/** The letter that the option behind a letter had before the options were moved. */
export function letterBefore(letter: string, options: number): string {
  const place = LETTERS.indexOf(letter);
  return place === -1 ? letter : LETTERS[(place + 1) % options];
}

export interface AgainResults extends PublicResults {
  /** How many options each question has. */
  options: string;
}

export interface AgainScore {
  id: string;
  /** The share of questions where it chose the same option both times. */
  same: number;
  /** The share right the first time, on these questions only, and then the second. */
  first: number;
  second: number;
}

const share = (letters: string[], isRight: (letter: string, index: number) => boolean) =>
  letters.filter(isRight).length / letters.length;

/** Sets the second set of answers beside the first. */
export function summariseAgain(before: PublicResults, again: AgainResults): AgainScore[] {
  const answers = pickAgain(Array.from(before.answers), before.skills.length);
  const lettersOf = (runs: PublicRun[], id: string) =>
    Array.from(runs.find(({ model }) => model === id)!.letters);
  return again.runs
    .map(({ model: id }) => {
      const first = pickAgain(lettersOf(before.runs, id), before.skills.length);
      const second = lettersOf(again.runs, id).map((letter, index) =>
        letterBefore(letter, Number(again.options[index])),
      );
      return {
        id,
        same: share(second, (letter, i) => LETTERS.includes(letter) && letter === first[i]),
        first: share(first, (letter, i) => letter === answers[i]),
        second: share(second, (letter, i) => letter === answers[i]),
      };
    })
    .sort((a, b) => b.same - a.same || a.id.localeCompare(b.id));
}
