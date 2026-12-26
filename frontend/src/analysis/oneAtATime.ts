const PAUSE_EVERY_MS = 50;

/** Hands the thread back, so a message that is waiting, such as a cancellation, gets handled. */
function pause(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

/**
 * Puts texts, or the groups of labels for one text, through a model one at a time. The 8 bit
 * models set their number ranges from everything they are given at once, padding included, so
 * a message scored in a batch can come out several points away from the same message scored alone.
 *
 * Gives up between items once the answer is no longer wanted, so work on a text the visitor
 * has since changed does not hold up the text they are looking at.
 */
export async function eachAlone<Item, Output>(
  items: Item[],
  run: (item: Item) => Promise<Output>,
  stillWanted: () => boolean = () => true,
): Promise<Output[]> {
  const outputs: Output[] = [];
  let lastPause = performance.now();
  for (const item of items) {
    if (performance.now() - lastPause >= PAUSE_EVERY_MS) {
      await pause();
      lastPause = performance.now();
    }
    if (!stillWanted()) throw new Error("Stopped because the answer is no longer wanted.");
    outputs.push(await run(item));
  }
  return outputs;
}
