import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { MAX_PASSAGES, useLibrary } from "./useLibrary";

const passages = vi.hoisted(() => new Map<string, string[]>());
vi.mock("./openStore", () => ({
  openStore: async () => ({
    saved: true,
    store: {
      sources: async () => [...passages].map(([name, texts]) => ({ name, passages: texts.length })),
      memories: async () => [],
      standings: async () => [],
      removeSource: async (name: string) => passages.delete(name),
      addPassages: async (name: string, texts: string[]) => passages.set(name, texts),
    },
  }),
}));

const embed = async (texts: string[]) => texts.map(() => [1, 0]);
const lines = (count: number) => Array.from({ length: count }, (_, i) => `Line ${i}`).join("\n");

async function openLibrary() {
  const { result } = renderHook(() => useLibrary(true, embed));
  await waitFor(() => expect(result.current.phase).toBe("ready"));
  return result;
}

beforeEach(() => passages.clear());

test("lets a newer copy of a large document take the place of the old one", async () => {
  const library = await openLibrary();
  await act(() => library.current.add("reviews.csv", lines(MAX_PASSAGES - 1)));

  await act(() => library.current.add("reviews.csv", lines(MAX_PASSAGES)));

  expect(library.current.total).toBe(MAX_PASSAGES);
});

test("refuses text that would not fit beside what is there", async () => {
  const library = await openLibrary();
  await act(() => library.current.add("reviews.csv", lines(MAX_PASSAGES)));

  await expect(library.current.add("notes.txt", "One more")).rejects.toThrow(
    `That would make ${MAX_PASSAGES + 1} passages`,
  );
});

test("says so when a file has no text in it", async () => {
  const library = await openLibrary();

  await expect(library.current.add("empty.txt", "\n \n")).rejects.toThrow(
    "There is no text to add in empty.txt.",
  );
});
