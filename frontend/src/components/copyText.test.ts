import { expect, test, vi } from "vitest";
import { copyText } from "./copyText";

function setUp({ clipboard, oldWay }: { clipboard: unknown; oldWay: boolean }) {
  const copied: string[] = [];
  Object.assign(navigator, { clipboard });
  document.execCommand = vi.fn(() => {
    copied.push((document.activeElement as HTMLTextAreaElement).value);
    return oldWay;
  });
  return copied;
}

const REFUSED = { writeText: () => Promise.reject(new DOMException("denied", "NotAllowedError")) };

test("copies through the clipboard API when it is allowed", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const copied = setUp({ clipboard: { writeText }, oldWay: true });

  expect(await copyText("a link")).toBe(true);
  expect(writeText).toHaveBeenCalledWith("a link");
  expect(copied).toEqual([]);
});

test.each([
  ["refused", REFUSED],
  ["missing", undefined],
])("copies the older way when the clipboard API is %s", async (_, clipboard) => {
  const copied = setUp({ clipboard, oldWay: true });

  expect(await copyText("a link")).toBe(true);
  expect(copied).toEqual(["a link"]);
  expect(document.querySelector("textarea")).toBeNull();
});

test("says so when neither way works", async () => {
  setUp({ clipboard: REFUSED, oldWay: false });

  expect(await copyText("a link")).toBe(false);
});
