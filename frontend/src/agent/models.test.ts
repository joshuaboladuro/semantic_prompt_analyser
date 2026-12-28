import { expect, test } from "vitest";
import { DEFAULT_MODEL, findModel, modelName, MODELS } from "./models";

test("lists each model once, with a price to work the cost out from", () => {
  expect(new Set(MODELS.map((model) => model.id)).size).toBe(MODELS.length);
  for (const { inputPrice, outputPrice } of MODELS) {
    expect(inputPrice).toBeGreaterThan(0);
    expect(outputPrice).toBeGreaterThan(0);
  }
});

test("starts the chat with a model on the list", () => {
  expect(findModel(DEFAULT_MODEL)).toBeDefined();
});

test("names a model on the list, and shows the id of one it has never heard of", () => {
  expect(modelName("openai/gpt-oss-20b")).toBe("gpt-oss 20B");
  expect(modelName("someone/new-model")).toBe("someone/new-model");
});
