/** Quoted words and code, which may have to be given exactly as they were written. */
const QUOTED_OR_CODE = /("[^"\n]*"|\u201c[^\u201d\n]*\u201d|`[^`]*`)/;
/** A long dash that opens a line or a table cell, as a list marker or an empty value. */
const OPENING_DASH = /(^|\|)([^\S\r\n]*)[\u2014\u2015]+/gm;
/**
 * A long dash that joins two parts of a sentence. A percent sign, am or pm is taken along with the
 * number before it, and a currency sign with the one after, to tell a range such as £10 to £20.
 * The spaces may be ones that do not break, which some models put beside a dash or a percent sign.
 */
const JOINING_DASH =
  /(\d\s?(?:%|[ap]m)|[^\s|])(?:([^\S\r\n]*)[\u2014\u2015]+([^\S\r\n]*)|[^\S\r\n]+\u2013[^\S\r\n]+)(?=([£$€]?\d|[^|]?))/g;

/** What a quote holds, without the full stop or dots a model may have ended it with. */
const wordsInside = (quote: string) => quote.slice(1, -1).replace(/[\s.,\u2026]+$/, "");

/**
 * Swaps the long dashes a language model writes for commas, whatever it was asked to do.
 * Code stays as it is, and so does a quote taken from one of the visitor's own texts.
 */
export function withoutLongDashes(text: string, visitorTexts: string[]): string {
  const isVerbatim = (part: string) =>
    part.startsWith("`") || visitorTexts.some((source) => source.includes(wordsInside(part)));

  // A long dash can sit beside a quote, so each quote is held as one character while they go.
  const kept: string[] = [];
  const held = text
    .split(QUOTED_OR_CODE)
    .map((part, index) =>
      index % 2 === 1 && isVerbatim(part) ? `\ue000${kept.push(part) - 1}\ue001` : part,
    )
    .join("");
  return held
    .replace(OPENING_DASH, "$1$2-")
    .replace(
      JOINING_DASH,
      (match, before: string, left: string | undefined, right: string, after: string) => {
        const isRange = !left && !right && /^\d/.test(before) && /\d$/.test(after);
        if (isRange) return match;
        const ends = !after || /\s/.test(after);
        const mark = /[.,;:!?(]/.test(before) || !after ? "" : ",";
        return `${before}${mark}${ends || before === "(" ? "" : " "}`;
      },
    )
    .replace(/\ue000(\d+)\ue001/g, (match, index: string) => kept[Number(index)] ?? match);
}
