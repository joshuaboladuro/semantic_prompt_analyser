import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import summary from "@/study/public/summary.json";
import { PublicQuestions } from "./PublicQuestions";

const rows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

test("lists every model with the best first", () => {
  render(<PublicQuestions />);

  expect(rows()).toHaveLength(summary.scores.length);
  expect(rows()[0].textContent).toContain(summary.scores[0].model.name);
});

test("can show only the models with open weights", () => {
  render(<PublicQuestions />);
  fireEvent.click(screen.getByRole("button", { name: "Open weights" }));

  const open = summary.scores.filter(({ model }) => model.openWeights);
  expect(rows()).toHaveLength(open.length);
  for (const row of rows()) expect(row.textContent).toContain("open weights");
});
