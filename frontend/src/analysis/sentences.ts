const LIST_NUMBER = /^\s*\d{1,2}[.)]\s*$/;
const TITLE = /\b(?:Mr|Mrs|Ms|Dr|Prof|St)\. *$/;
/** A full stop with a lower case word after it, as people type in a hurry. */
const LOWER_CASE_START = /(\p{L}{2,})\.[ \t]+(?=\p{Ll})/gu;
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
 * takes the lower case letter to mean the sentence carries on.
 */
function breakBeforeLowerCase(text: string): string {
  return text.replace(LOWER_CASE_START, (match, word: string) =>
    SHORT_FORMS.has(word.toLowerCase()) ? match : `${word}.\n`,
  );
}

/** Splits text into trimmed sentences using the browser's own language rules. */
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences: string[] = [];
  // The browser ends a sentence after "1." and "Dr.", so those wait for the words they belong to.
  let waiting = "";
  for (const { segment } of segmenter.segment(breakBeforeLowerCase(text))) {
    waiting += segment;
    if (LIST_NUMBER.test(segment) || TITLE.test(segment)) continue;
    sentences.push(waiting);
    waiting = "";
  }
  return [...sentences, waiting].map((sentence) => sentence.trim()).filter(Boolean);
}
