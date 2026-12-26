/**
 * The start of a text, up to a length. An emoji takes two places in a string, and one cut down the
 * middle shows as a broken character and can make a model provider refuse the whole request.
 */
export function clip(text: string, length: number): string {
  return text.slice(0, length).replace(/[\uD800-\uDBFF]$/, "");
}
