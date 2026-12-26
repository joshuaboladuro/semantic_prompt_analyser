import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { CopyLinkButton } from "./CopyLinkButton";

test("copies a link that carries the text and confirms it", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });

  render(<CopyLinkButton text="Great work" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy link to this result" }));

  expect(await screen.findByText("Link copied")).toBeTruthy();
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/#text=Great+work`);
});

test("says so when the browser will not copy", async () => {
  const writeText = vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError"));
  Object.assign(navigator, { clipboard: { writeText } });
  document.execCommand = vi.fn(() => false);

  render(<CopyLinkButton text="Great work" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy link to this result" }));

  expect(await screen.findByText("Could not copy")).toBeTruthy();
});
