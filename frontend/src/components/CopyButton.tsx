"use client";

import { Check, Copy, X, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ICON_BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { copyText } from "./copyText";

const CONFIRMATION_MS = 2000;
const FAILED = "Could not copy";

interface Props {
  /** Read when the button is pressed, so the value can depend on the page as it is then. */
  value: () => string;
  label: string;
  copiedLabel: string;
  icon?: LucideIcon;
  iconOnly?: boolean;
}

export function CopyButton({ value, label, copiedLabel, icon, iconOnly = false }: Props) {
  const [outcome, setOutcome] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!outcome) return;
    const timer = setTimeout(() => setOutcome(null), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [outcome]);

  const copy = async () => setOutcome((await copyText(value())) ? "copied" : "failed");

  const { Icon, name } = {
    copied: { Icon: Check, name: copiedLabel },
    failed: { Icon: X, name: FAILED },
    waiting: { Icon: icon ?? Copy, name: label },
  }[outcome ?? "waiting"];
  return (
    <button
      type="button"
      onClick={copy}
      title={iconOnly ? name : undefined}
      className={iconOnly ? ICON_BUTTON : QUIET_BUTTON}
    >
      <Icon size={16} aria-hidden />
      <span className={iconOnly ? "sr-only" : ""}>{name}</span>
    </button>
  );
}
