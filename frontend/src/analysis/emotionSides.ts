import type { Label } from "./types";

/** The grouping published with GoEmotions, the set of labels the emotion model learned. */
const POSITIVE = [
  "admiration",
  "amusement",
  "approval",
  "caring",
  "desire",
  "excitement",
  "gratitude",
  "joy",
  "love",
  "optimism",
  "pride",
  "relief",
];
const NEGATIVE = [
  "anger",
  "annoyance",
  "disappointment",
  "disapproval",
  "disgust",
  "embarrassment",
  "fear",
  "grief",
  "nervousness",
  "remorse",
  "sadness",
];

/** Null for the four that can go either way: confusion, curiosity, realization and surprise. */
export function emotionSide(emotion: string): Exclude<Label, "neutral"> | null {
  if (POSITIVE.includes(emotion)) return "positive";
  return NEGATIVE.includes(emotion) ? "negative" : null;
}
