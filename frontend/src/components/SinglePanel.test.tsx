import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import type { ModelStatus } from "@/analysis/client";
import { DEBOUNCE_MS } from "@/analysis/useLiveSentiment";
import { SETTLE_MS } from "@/analysis/useHistory";
import { MIXED_EXAMPLE } from "./examples";
import { SinglePanel } from "./SinglePanel";

const LOADING: ModelStatus = { phase: "loading", loadedBytes: 1, totalBytes: 2 };

const onSharedLink = vi.fn();

const panel = (
  <SinglePanel
    status={LOADING}
    classify={async () => []}
    emotionStatus={LOADING}
    readEmotions={async () => []}
    labelStatus={LOADING}
    shareLabels={async () => []}
    onAskAi={() => {}}
    onSharedLink={onSharedLink}
  />
);

test("keeps what was typed before the scripts loaded", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(panel);
  container.querySelector("textarea")!.value = "Too slow";

  render(panel, { container, hydrate: true });

  expect(await screen.findByText("8/2000")).toBeTruthy();
  expect(screen.getByLabelText<HTMLTextAreaElement>("Text to analyse").value).toBe("Too slow");
});

test("leaves the box empty for someone already in it", () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(panel);
  container.querySelector("textarea")!.focus();

  render(panel, { container, hydrate: true });

  expect(box().value).toBe("");
});

function box() {
  return screen.getByLabelText<HTMLTextAreaElement>("Text to analyse");
}

test("opens on an example, all of it selected once the box is used", () => {
  render(panel);

  expect(box().value).toBe(MIXED_EXAMPLE);
  fireEvent.focus(box());
  expect(box().selectionEnd! - box().selectionStart!).toBe(MIXED_EXAMPLE.length);
});

test("brings an example back from the empty state", () => {
  render(panel);
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(box().value).toBe("");

  fireEvent.click(screen.getByRole("button", { name: "Try an example" }));

  expect(box().value).toBe(MIXED_EXAMPLE);
});

test("shows the text of a shared link opened while the page is already open", () => {
  render(panel);

  window.location.hash = "text=Never+again";
  fireEvent(window, new HashChangeEvent("hashchange"));

  expect(box().value).toBe("Never again");
  expect(onSharedLink).toHaveBeenCalledOnce();
});

afterEach(() => vi.useRealTimers());

const scored = async (texts: string[]) =>
  texts.map(() => ({ positive: 0.8, neutral: 0.1, negative: 0.1 }));

test("does not list the opening example as recent when typing carries on without a pause", async () => {
  vi.useFakeTimers();
  localStorage.clear();
  render(<SinglePanel {...panel.props} status={{ phase: "ready" }} classify={scored} />);
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));

  const message = "A long note about the kettle.";
  for (let typed = 1; typed <= message.length; typed++) {
    fireEvent.change(box(), { target: { value: message.slice(0, typed) } });
    await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS / 3));
  }
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
  await act(() => vi.advanceTimersByTimeAsync(SETTLE_MS));

  const recent = JSON.parse(localStorage.getItem("history") ?? "[]");
  expect(recent.map(({ text }: { text: string }) => text)).toEqual([message]);
});

test("marks the scores as out of date while a changed message is being scored", async () => {
  vi.useFakeTimers();
  render(<SinglePanel {...panel.props} status={{ phase: "ready" }} classify={scored} />);
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
  const outOfDate = () => screen.getByLabelText("Result").querySelector("[aria-busy=true]");
  expect(outOfDate()).toBeNull();

  fireEvent.change(box(), { target: { value: "Something else" } });
  expect(outOfDate()).toBeTruthy();

  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
  expect(outOfDate()).toBeNull();
});
