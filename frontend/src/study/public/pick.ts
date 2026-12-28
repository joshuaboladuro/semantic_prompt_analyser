import { LETTERS, type Question } from "../study";

/** A question before its options are put in order. The first option is the right one. */
export interface Draft {
  text: string;
  question: string;
  options: string[];
}

export type Random = () => number;

/** The same numbers every time for the same seed, so anyone can draw the same questions. */
export function seededRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function shuffled<T>(items: T[], random: Random): T[] {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last--) {
    const other = Math.floor(random() * (last + 1));
    [result[last], result[other]] = [result[other], result[last]];
  }
  return result;
}

/**
 * Draws from each group in turn, so a common label cannot crowd out a rare one. The spare items
 * are only drawn once a group has run out. A bigger draw starts with the same items.
 */
export function drawEvenly<T>(
  items: T[],
  groupOf: (item: T) => string,
  count: number,
  random: Random,
  spare: T[] = [],
): T[] {
  const groups = new Map<string, T[]>();
  for (const item of [...shuffled(items, random), ...spare]) {
    groups.set(groupOf(item), [...(groups.get(groupOf(item)) ?? []), item]);
  }
  const queues = [...groups.keys()].sort().map((name) => groups.get(name)!);
  const drawn: T[] = [];
  for (let round = 0; drawn.length < count; round++) {
    const next = queues.flatMap((queue) => queue.slice(round, round + 1));
    if (next.length === 0) throw new Error(`There are only ${drawn.length} of ${count} to draw.`);
    drawn.push(...next);
  }
  return drawn.slice(0, count);
}

/** Mixes the options, so a model that likes one letter gains nothing by it. */
export function toQuestion(skill: string, draft: Draft, random: Random): Question {
  const options = shuffled(draft.options, random);
  return { ...draft, skill, options, answer: LETTERS[options.indexOf(draft.options[0])] };
}
