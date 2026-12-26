const NEGATIVE_WORD =
  /\b(?:no|not|never|none|nobody|nothing|nowhere|neither|nor|without|cannot)\b|n['’]t\b/i;
/** The same short forms typed in a hurry, such as "dont" and "wasnt". */
const NO_APOSTROPHE =
  /\b(?:ai|are|ca|could|did|does|do|had|has|have|is|must|should|was|were|wo|would)nt\b/i;

const isNegative = (text: string) => NEGATIVE_WORD.test(text) || NO_APOSTROPHE.test(text);

/**
 * Says so when one of two versions has a word like "not" and the other does not. Embeddings put
 * "it was on time" and "it was not on time" close together, so similarity alone can miss a reversal.
 */
export function describeNegation(first: string, second: string): string | null {
  const inFirst = isNegative(first);
  if (inFirst === isNegative(second)) return null;
  const version = inFirst ? "first" : "second";
  return `Only the ${version} version has a word like "not", so check they still make the same point.`;
}
