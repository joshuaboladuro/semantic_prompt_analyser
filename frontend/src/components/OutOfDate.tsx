import type { ReactNode } from "react";

interface Props {
  /** Whether the text has changed since what is inside was measured. */
  when: boolean;
  className?: string;
  children: ReactNode;
}

/** A long message takes seconds to score, so its old scores fade until its own arrive. */
export function OutOfDate({ when, className = "", children }: Props) {
  return (
    <div
      aria-busy={when}
      className={`transition-opacity ${when ? "opacity-40 delay-500" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
