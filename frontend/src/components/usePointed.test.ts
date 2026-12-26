import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SETTLE_MS, usePointed } from "./usePointed";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("settles while the pointer keeps moving over the same thing", () => {
  const { result } = renderHook(() => usePointed<string>());

  for (let move = 0; move < 5; move++) {
    act(() => result.current[1]("positive"));
    act(() => vi.advanceTimersByTime(SETTLE_MS / 4));
  }

  expect(result.current[0]).toBe("positive");
});
