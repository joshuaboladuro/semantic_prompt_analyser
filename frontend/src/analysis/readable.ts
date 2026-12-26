/**
 * Bold, italic and script letters pasted into social posts, full width ones, and joined letters
 * such as the "fi" in text copied from a PDF. Each has a plain form the tokenizers know.
 */
const STYLED_LETTERS =
  /[\u{1D400}-\u{1D7FF}\u2102\u210A-\u2113\u2115\u2119-\u211D\u2124\u2128\u212C\u212D\u212F-\u2131\u2133\u2134\uFB00-\uFB06\uFF01-\uFF5E]/gu;

/**
 * Emoji, arrows, numbers in circles or boxes and the shapes people use as bullets, with the
 * joiners that tie several together. \u20E3 is the box drawn round the digit before it.
 */
const SYMBOLS =
  /[\u{1F000}-\u{1FAFF}\u203C\u2049\u20E3\u2190-\u21FF\u2219\u2300-\u23FF\u2460-\u24FF\u25A0-\u27BF\u2B00-\u2BFF][\u{1F000}-\u{1FAFF}\u203C\u2049\u20E3\u2190-\u21FF\u2219\u2300-\u23FF\u2460-\u24FF\u25A0-\u27BF\u2B00-\u2BFF\uFE0F\u200D]*/gu;

/**
 * Rewrites the characters that would make the tokenizers give up on a whole word. An unknown
 * symbol takes the word it touches with it, so "awful😡" would lose "awful" without the spaces.
 */
export function readable(text: string): string {
  return text
    .replace(STYLED_LETTERS, (letter) => letter.normalize("NFKC"))
    .replace(SYMBOLS, " $& ");
}
