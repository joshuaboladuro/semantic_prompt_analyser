import { splitWords } from "@/analysis/words";
import { stepScores } from "./stepScores";
import { LOST_POINT } from "./toolResults";

interface Step {
  name: string;
  input: Record<string, unknown>;
}

interface Comparison extends Record<string, unknown> {
  before: string;
  after: string;
}

const QUOTED = /["\u201c]([^"\u201c\u201d]+)["\u201d]/g;

/** Below this a one line answer is more likely to be about the rewrite than to be one. */
const MIN_SHARED_WORDS = 1 / 3;
/** A smaller rise in the negative share than this is too little to bring up. */
const WORSE_FROM = 0.05;
const ASKS_FOR_HARSHER = /\b(negative|angr|harsh|blunt|firm|strong|stern|critical|rude|sarcas)/i;

const wordsOf = (text: string) =>
  splitWords(text.toLowerCase().replaceAll("’", "'"))
    .filter(({ isWord }) => isWord)
    .map((token) => token.text)
    .join(" ");

/** Whether an answer gives the text word for word, whatever its quote marks and styling. */
export function givesText(answer: string, text: string): boolean {
  return ` ${wordsOf(answer)} `.includes(` ${wordsOf(text)} `);
}

/** The rewrites a model wrote and measured, leaving out wordings that came from the visitor. */
function measuredRewrites(prompt: string, steps: Step[]): Comparison[] {
  return steps
    .filter(({ name }) => name === "compare")
    .map(({ input }) => input)
    .filter((input): input is Comparison =>
      [input.before, input.after].every((text) => typeof text === "string"),
    )
    .filter(({ after }) => !givesText(prompt, after));
}

/**
 * The rewrite a model measured last, when its answer gives none of the ones it measured.
 * A small model often words it afresh in the answer and quotes the scores of the version before.
 */
export function swappedRewrite(prompt: string, steps: Step[], answer: string): Comparison | null {
  const rewrites = measuredRewrites(prompt, steps);
  const given = rewrites.some(({ after }) => givesText(answer, after));
  return given ? null : (rewrites.at(-1) ?? null);
}

/** A small model often answers with nothing but the rewrite, and leaves the quote marks off. */
function isBareRewrite(answer: string, { before, after }: Comparison): boolean {
  if (answer.includes("\n") || answer.includes("%")) return false;
  const known = new Set(`${wordsOf(before)} ${wordsOf(after)}`.split(" "));
  const words = wordsOf(answer).split(" ");
  return words.filter((word) => known.has(word)).length / words.length >= MIN_SHARED_WORDS;
}

/** The comparison still to make when an answer gives a rewrite that no step measured. */
export function comparisonToMake(prompt: string, steps: Step[], answer: string): Comparison | null {
  const swapped = swappedRewrite(prompt, steps, answer);
  if (!swapped) return null;
  const [after] = Array.from(answer.matchAll(QUOTED), ([, text]) => text.trim())
    .filter((text) => text && !givesText(prompt, text))
    .sort((a, b) => b.length - a.length);
  if (after) return { before: swapped.before, after };
  return isBareRewrite(answer, swapped) ? { before: swapped.before, after: answer } : null;
}

type FinishedStep = Step & { output: string | null };

/** The measured step for the rewrite an answer gives, or the last one when it gives none of them. */
function stepBehind(prompt: string, steps: FinishedStep[], answer: string) {
  const compared = steps.filter((step) => measuredRewrites(prompt, [step]).length > 0);
  return (
    compared.findLast(({ input }) => givesText(answer, String(input.after))) ?? compared.at(-1)
  );
}

/** Whether the rewrite an answer gives was found to say something else than the original. */
export function losesPoint(prompt: string, steps: FinishedStep[], answer: string): boolean {
  return Boolean(stepBehind(prompt, steps, answer)?.output?.includes(LOST_POINT));
}

/** Whether the rewrite an answer gives reads as more negative, when nobody asked for that. */
export function readsWorse(prompt: string, steps: FinishedStep[], answer: string): boolean {
  if (ASKS_FOR_HARSHER.test(prompt.replace(QUOTED, ""))) return false;
  const [before, after] = stepScores(stepBehind(prompt, steps, answer)?.output ?? "");
  return Boolean(before && after) && after.scores.negative - before.scores.negative >= WORSE_FROM;
}
