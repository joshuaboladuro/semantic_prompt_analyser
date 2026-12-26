const LIST_NUMBER = /^\s*\d{1,2}[.)]\s*$/;
/** Titles and short forms that are nearly always followed by a name. */
const BEFORE_A_NAME = /\b(?:Mr|Mrs|Ms|Dr|Prof|Rev|Capt|Sgt|St|Mt|vs|[Ee]sp|[Ii]ncl|e\.g|i\.e)\. *$/;
const STARTS_A_LIST = /^\s*1[.)]\s/;
const NUMBER_IN_A_LIST = /\s+(\d{1,2})[.)](?=\s)/g;
/** A full stop with a lower case word after it, as people type in a hurry. */
const LOWER_CASE_START = /(\p{L}{2,})\.[ \t]+(?=\p{Ll})/gu;
/** Two sentences with the space left out, as in "Love it.Would buy again", but not Booking.com or Node.JS. */
const NO_SPACE = /(\p{Ll}{2}[.!?])(?!(?:Com|Net|Org|Co)\b)(?=\p{Lu}\p{Ll}*[\s'’,])/gu;
/** Short forms that are often followed by a lower case word in the same sentence. */
const SHORT_FORMS = new Set([
  "approx",
  "co",
  "dept",
  "esp",
  "est",
  "etc",
  "hrs",
  "inc",
  "incl",
  "ltd",
  "min",
  "mins",
  "no",
  "st",
  "vs",
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
]);

/**
 * Ends the line after "awful." in "it was awful. the staff were kind", because the browser
 * takes the lower case letter to mean the sentence carries on, and where a space was left out.
 */
function breakWhereTheBrowserWouldNot(text: string): string {
  return text
    .replace(LOWER_CASE_START, (match, word: string) =>
      SHORT_FORMS.has(word.toLowerCase()) ? match : `${word}.\n`,
    )
    .replace(NO_SPACE, "$1\n");
}

/** Puts each item of "1. Great food 2. Bad service" on its own line, as long as the numbers count up. */
function breakBeforeListNumbers(text: string): string {
  if (!STARTS_A_LIST.test(text)) return text;
  let next = 2;
  return text.replace(NUMBER_IN_A_LIST, (match, number: string) => {
    if (Number(number) !== next) return match;
    next += 1;
    return `\n${match.trimStart()}`;
  });
}

/** Splits text into trimmed sentences using the browser's own language rules. */
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const prepared = breakWhereTheBrowserWouldNot(breakBeforeListNumbers(text));
  const sentences: string[] = [];
  // The browser ends a sentence after "1." and "Dr.", so those wait for the words they belong to.
  let waiting = "";
  for (const { segment } of segmenter.segment(prepared)) {
    waiting += segment;
    if (LIST_NUMBER.test(segment) || BEFORE_A_NAME.test(segment)) continue;
    sentences.push(waiting);
    waiting = "";
  }
  return [...sentences, waiting].map((sentence) => sentence.trim()).filter(Boolean);
}
