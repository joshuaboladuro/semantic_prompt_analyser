import { expect, test } from "vitest";
import { runsPastTheModels } from "./longText";

test("flags a message only once it is longer than the models read", () => {
  expect(runsPastTheModels("a".repeat(2000))).toBe(false);
  expect(runsPastTheModels("a".repeat(2001))).toBe(true);
});
