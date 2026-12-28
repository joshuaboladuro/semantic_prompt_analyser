/** Quoted words and code, which are given exactly as they were written. */
const VERBATIM = /("[^"\n]*"|\u201c[^\u201d\n]*\u201d|`[^`]*`)/;
/** A long dash joining two parts of a sentence, not an empty table cell. */
const JOINING_DASH = /([^\s|])(?:[ \t]*\u2014[ \t]*|[ \t]+\u2013[ \t]+)(?=[^\s|])/g;

/** Swaps the long dashes a language model writes for commas, whatever it was asked to do. */
export function withoutLongDashes(text: string): string {
  // A long dash can sit beside a quote, so each quote is held as one character while they go.
  const kept: string[] = [];
  const held = text
    .split(VERBATIM)
    .map((part, index) => (index % 2 === 1 ? `\ue000${kept.push(part) - 1}\ue001` : part))
    .join("");
  return held
    .replace(JOINING_DASH, (match, before: string, offset: number) => {
      const after = held[offset + match.length];
      if (/\d/.test(before) && /\d/.test(after)) return match;
      return /[.,;:!?]/.test(before) ? `${before} ` : `${before}, `;
    })
    .replace(/\ue000(\d+)\ue001/g, (_, index: string) => kept[Number(index)]);
}
