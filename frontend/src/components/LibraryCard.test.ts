import { expect, test } from "vitest";
import { nameFor } from "./LibraryCard";

test("names pasted text after its first line, cut short when it is long", () => {
  expect(nameFor("\nMeeting notes\nWe agreed to wait.", [])).toBe("Meeting notes");
  expect(nameFor("The parcel was late and nobody answered the phone.", [])).toBe(
    "The parcel was late and nobody answered...",
  );
});

test("numbers pasted text that starts like one already there", () => {
  expect(nameFor("Meeting notes\nTuesday", ["Meeting notes"])).toBe("Meeting notes (2)");
  expect(nameFor("Meeting notes\nFriday", ["Meeting notes", "Meeting notes (2)"])).toBe(
    "Meeting notes (3)",
  );
});
