const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF]|\p{Emoji_Presentation}/u;

export function hasEmoji(text: string): boolean {
  return EMOJI.test(text);
}

export function hasWords(text: string): boolean {
  return /\p{L}/u.test(text);
}
