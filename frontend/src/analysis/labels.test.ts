import { expect, test } from "vitest";
import metrics from "../../public/models/labels/metrics.json";
import {
  BUILT_IN_GROUPS,
  MAX_OWN_LABELS,
  TOPIC,
  inAskedOrder,
  ownLabelGroup,
  parseOwnLabels,
  rankShares,
  readGroups,
  shareGroup,
} from "./labels";

test("every built in group has a template with one slot and no repeated labels", () => {
  for (const group of BUILT_IN_GROUPS) {
    expect(group.template.split("{}")).toHaveLength(2);
    expect(new Set(group.labels).size).toBe(group.labels.length);
  }
});

test("splits typed labels on commas and trims them", () => {
  expect(parseOwnLabels(" refund , late delivery,praise ")).toEqual([
    "refund",
    "late delivery",
    "praise",
  ]);
});

test("drops blank and repeated labels, whatever their case", () => {
  expect(parseOwnLabels("refund,, Refund , praise,")).toEqual(["refund", "praise"]);
});

test("keeps no more labels than the limit", () => {
  const typed = Array.from({ length: MAX_OWN_LABELS + 3 }, (_, index) => `label ${index}`);

  expect(parseOwnLabels(typed.join(","))).toHaveLength(MAX_OWN_LABELS);
});

test("does not cut an emoji in half when a typed label is too long", () => {
  expect(parseOwnLabels(`${"a".repeat(39)}😀`)).toEqual(["a".repeat(39)]);
});

test("makes no group from fewer than two labels", () => {
  expect(ownLabelGroup([])).toBeNull();
  expect(ownLabelGroup(["refund"])).toBeNull();
  expect(ownLabelGroup(["refund", "praise"])?.labels).toEqual(["refund", "praise"]);
});

test("puts the pipeline's scores back in the order the labels were asked in", () => {
  const ranked = { labels: ["praise", "question", "request"], scores: [0.7, 0.2, 0.1] };

  expect(inAskedOrder(["question", "request", "praise"], ranked)).toEqual([0.2, 0.1, 0.7]);
});

test("asks about labels with styled letters, emoji and dollar signs as they read", async () => {
  // The library fills the template with String.replace, where a dollar sign has a meaning of its own.
  const claims: string[] = [];
  const rankLabels = async (
    _text: string,
    labels: string[],
    { hypothesis_template }: { hypothesis_template: string },
  ) => {
    claims.push(...labels.map((label) => hypothesis_template.replace("{}", label)));
    return { labels: labels.toReversed(), scores: [0.7, 0.3] };
  };
  const labels = ["𝗹𝗮𝘁𝗲😡", "costs $$$ and $&"];

  const shares = await shareGroup(rankLabels, "Late", { name: "Claim", template: "{}", labels });

  expect(claims).toEqual(["late 😡 ", "costs $$$ and $&"]);
  expect(shares).toEqual([0.3, 0.7]);
});

test("ranks labels by share, in tenths that total 100.0%", () => {
  const ranked = rankShares(["question", "request", "praise"], [1 / 3, 1 / 6, 1 / 2]);

  expect(ranked).toEqual([
    { label: "praise", tenths: 500 },
    { label: "question", tenths: 333 },
    { label: "request", tenths: 167 },
  ]);
});

test("names each group's shares after the group they were asked about", () => {
  const groups = [
    { name: "Intent", template: "This is a {}.", labels: ["question", "request"] },
    { name: "Tone", template: "The tone is {}.", labels: ["angry", "polite"] },
  ];

  const readings = readGroups(groups, [
    [0.25, 0.75],
    [0.9, 0.1],
  ]);

  expect(readings.map((reading) => [reading.name, reading.ranked[0].label])).toEqual([
    ["Intent", "request"],
    ["Tone", "angry"],
  ]);
});

test("the published topic accuracy was measured with the topics the app offers", () => {
  // If this fails, run training/evaluate_labels.py again with the new topics.
  expect(metrics.labels).toEqual(TOPIC.labels);
  expect(metrics.template).toBe(TOPIC.template);
});
