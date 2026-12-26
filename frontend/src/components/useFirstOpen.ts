import { useEffect, useRef } from "react";

/** Runs once, the first time a tab is opened. A tab nobody looks at then costs nothing. */
export function useFirstOpen(open: boolean, onFirstOpen: () => void) {
  const opened = useRef(false);
  useEffect(() => {
    if (!open || opened.current) return;
    opened.current = true;
    onFirstOpen();
  });
}
