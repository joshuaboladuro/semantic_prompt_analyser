import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SentimentResult } from "./types";
import { SETTLE_MS, useHistory } from "./useHistory";

const entry = (text: string): SentimentResult => ({
  text,
  scores: { positive: 0.5, neutral: 0.3, negative: 0.2 },
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("saves a result once it has settled, not while it is still changing", () => {
  const { result, rerender } = renderHook(({ current }) => useHistory(current), {
    initialProps: { current: entry("Lov") },
  });

  rerender({ current: entry("Loved it") });
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  expect(result.current.history.map((item) => item.text)).toEqual(["Loved it"]);
});

test("brings back saved results on the next visit", () => {
  const first = renderHook(() => useHistory(entry("Loved it")));
  act(() => vi.advanceTimersByTime(SETTLE_MS));
  first.unmount();

  const { result } = renderHook(() => useHistory(null));

  expect(result.current.history.map((item) => item.text)).toEqual(["Loved it"]);
});

test("clearing forgets everything, including what was stored", () => {
  const { result } = renderHook(() => useHistory(entry("Loved it")));
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  act(() => result.current.clear());

  expect(result.current.history).toEqual([]);
  expect(renderHook(() => useHistory(null)).result.current.history).toEqual([]);
});

/** What the browser tells this tab once another one has written to the shared storage. */
function savedElsewhere(results: SentimentResult[]) {
  localStorage.setItem("history", JSON.stringify(results));
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: "history" }));
  });
}

test("keeps what another tab saved in the meantime", () => {
  const { result, rerender } = renderHook(({ current }) => useHistory(current), {
    initialProps: { current: null as SentimentResult | null },
  });
  savedElsewhere([entry("From the other tab")]);

  rerender({ current: entry("From this tab") });
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  expect(result.current.history.map((item) => item.text)).toEqual([
    "From this tab",
    "From the other tab",
  ]);
});

test("does not bring back what was cleared in another tab", () => {
  const { result } = renderHook(() => useHistory(entry("Loved it")));
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  savedElsewhere([]);

  expect(result.current.history).toEqual([]);
});
