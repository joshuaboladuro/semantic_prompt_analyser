import { expect, test } from "vitest";
import { citedPassages, plainCitations, withoutCitations } from "./citations";

test("lists each cited passage once, lowest first", () => {
  expect(citedPassages("Late [4]. Early [1, 2], but rarely [2][3].")).toEqual([1, 2, 3, 4]);
});

test("finds no citations in other brackets", () => {
  expect(citedPassages("Late [sic] in 2026 (see 3).")).toEqual([]);
});

test("takes citations out with the space before them", () => {
  expect(withoutCitations("Parcels are late [1, 2]. Boxes too [3].")).toBe(
    "Parcels are late. Boxes too.",
  );
});

test("puts citations in other brackets into square ones", () => {
  expect(plainCitations("Delays are common【1】【2】. Boxes get wet 【4†source】.")).toBe(
    "Delays are common [1] [2]. Boxes get wet [4].",
  );
});

test("writes out citations given as a range or in words", () => {
  expect(plainCitations("Late [1-3]. Wet [2–4]. Slow [1 and 2]. Lost [Passage 3].")).toBe(
    "Late [1, 2, 3]. Wet [2, 3, 4]. Slow [1, 2]. Lost [3].",
  );
  expect(plainCitations("Late [1, 2, and 4]. Wet [passages 1 & 5]. Slow [1, 3-5].")).toBe(
    "Late [1, 2, 4]. Wet [1, 5]. Slow [1, 3, 4, 5].",
  );
});

test("leaves other brackets as they were written", () => {
  const answer = "Late [sic], twice [10-12] in [2026], by [3 days] and [5-1].";
  expect(plainCitations(answer)).toBe(answer);
});
