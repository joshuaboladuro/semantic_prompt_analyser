import { expect, test, vi } from "vitest";
import { openStore } from "./openStore";

/** Hands out each lock once and never gives it back, as a browser does while the tab is open. */
function browserLocks() {
  const held = new Set<string>();
  return {
    request: async (name: string, _: unknown, onLock: (lock: object | null) => unknown) => {
      if (held.has(name)) return onLock(null);
      held.add(name);
      return onLock({ name });
    },
  };
}

test("still saves the library when the database opens on a second try", async () => {
  vi.stubGlobal("navigator", { locks: browserLocks() });
  vi.stubGlobal("location", { origin: "data:text/javascript,throw 'offline'//" });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await expect(openStore()).rejects.toBeTruthy();

  const database =
    "export const PGlite={create:async()=>({exec:async()=>{}})};export const vector={}";
  vi.stubGlobal("location", { origin: `data:text/javascript,${database}//` });

  expect((await openStore()).saved).toBe(true);
});
