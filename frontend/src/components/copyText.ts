/** Copies the way pages did before the clipboard API, by selecting the text in a box off screen. */
function copyFromBox(text: string): boolean {
  const focused = document.activeElement;
  const box = document.createElement("textarea");
  box.value = text;
  // Read only, so that a phone does not open its keyboard.
  box.readOnly = true;
  box.style.cssText = "position:fixed;top:0;left:-9999px";
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  try {
    return document.execCommand("copy");
  } finally {
    box.remove();
    if (focused instanceof HTMLElement) focused.focus();
  }
}

/**
 * Copies text and says whether it worked. The clipboard API is missing on a page served over
 * plain http, and browsers inside other apps often refuse it.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFromBox(text);
  }
}
