/** Passage numbers in square brackets after a sentence, like [2] or [1, 3]. */
const CITATION = /\s*\[(\d+(?:\s*,\s*\d+)*)\]/g;

/** The passage numbers an answer points to, lowest first, each once. */
export function citedPassages(answer: string): number[] {
  const numbers = [...answer.matchAll(CITATION)].flatMap(([, list]) => list.split(",").map(Number));
  return [...new Set(numbers)].sort((a, b) => a - b);
}

export function withoutCitations(answer: string): string {
  return answer.replace(CITATION, "");
}

/** The same numbers as a range or in words, like [1-3], [1 and 2] or [Passage 2]. */
const WORDED_CITATION =
  /\[(?:passages? )?(\d(?:[-\u2013]\d)?(?:(?:, ?and |, ?| and | ?& ?)\d(?:[-\u2013]\d)?)*)\]/gi;

/** Every number a range covers, or none when it runs backwards. */
function writeOut(range: string): number[] {
  const [first, last = first] = range.split(/[-\u2013]/).map(Number);
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/** Some models cite in ways of their own, like 【1】, 【2†source】 or [1-3], so all are made alike. */
export function plainCitations(answer: string): string {
  return answer
    .replace(/\s*【(\d+(?:\s*,\s*\d+)*)[^】]*】/g, " [$1]")
    .replace(WORDED_CITATION, (citation, list: string) => {
      const ranges = (list.match(/\d(?:[-\u2013]\d)?/g) ?? []).map(writeOut);
      return ranges.every((range) => range.length > 0) ? `[${ranges.flat().join(", ")}]` : citation;
    });
}
