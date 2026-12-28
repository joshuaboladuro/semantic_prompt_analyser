import { LABELS, type SentimentResult } from "./types";

export const HISTORY_LIMIT = 8;
export const STORAGE_KEY = "history";

/** Puts the newest result first, drops an older copy of the same text and keeps the list short. */
export function addToHistory(
  history: SentimentResult[],
  result: SentimentResult,
): SentimentResult[] {
  const others = history.filter((entry) => entry.text !== result.text);
  return [result, ...others].slice(0, HISTORY_LIMIT);
}

/** Every app run on localhost:3000 shares one storage, so another may have saved its own "history". */
function isResult(entry: Partial<SentimentResult> | null): entry is SentimentResult {
  return (
    typeof entry?.text === "string" &&
    LABELS.every((label) => typeof entry.scores?.[label] === "number")
  );
}

/**
 * Storage is passed as a function because a browser set to block cookies throws as soon as
 * `localStorage` is touched, before anything is read from it.
 */
export function loadHistory(storage: () => Pick<Storage, "getItem">): SentimentResult[] {
  try {
    const saved: unknown = JSON.parse(storage().getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isResult) : [];
  } catch {
    return [];
  }
}

export function saveHistory(
  storage: () => Pick<Storage, "setItem">,
  history: SentimentResult[],
): void {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Storage can be full or blocked. History is a convenience, so the app carries on without it.
  }
}
