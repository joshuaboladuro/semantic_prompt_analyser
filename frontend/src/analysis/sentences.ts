const LIST_NUMBER = /^\s*\d{1,2}[.)]\s*$/;
/** Titles and short forms that are nearly always followed by a name. */
const BEFORE_A_NAME = /\b(?:Mr|Mrs|Ms|Dr|Prof|St|Mt|vs|e\.g|i\.e)\. *$/;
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

/** Splits text into trimmed sentences using the browser's own language rules. */
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences: string[] = [];
  // The browser ends a sentence after "1." and "Dr.", so those wait for the words they belong to.
  let waiting = "";
  for (const { segment } of segmenter.segment(breakWhereTheBrowserWouldNot(text))) {
    waiting += segment;
    if (LIST_NUMBER.test(segment) || BEFORE_A_NAME.test(segment)) continue;
    sentences.push(waiting);
    waiting = "";
  }
  return [...sentences, waiting].map((sentence) => sentence.trim()).filter(Boolean);
}
