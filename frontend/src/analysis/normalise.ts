import { readable } from "./readable";

const USER = /@\w+/g;
const LINK = /https?:\/\/\S+/g;

/**
 * Masks user names and links the way the TweetEval training data does, so the
 * model sees text in the same shape it was trained on.
 */
export function normalise(text: string): string {
  return readable(text.replace(USER, "@user").replace(LINK, "http"));
}

/** Whether a message has anything to read besides figures, symbols, user names and links. */
export function hasWords(text: string): boolean {
  return /\p{L}/u.test(text.replace(USER, "").replace(LINK, ""));
}
