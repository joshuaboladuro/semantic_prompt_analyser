/**
 * The models stop after 512 tokens, the pieces words are cut into. English runs to about four
 * characters a token, so past this length the end of a message is probably not read.
 */
const CHARACTERS_READ = 2000;

export function runsPastTheModels(text: string): boolean {
  return text.length > CHARACTERS_READ;
}
