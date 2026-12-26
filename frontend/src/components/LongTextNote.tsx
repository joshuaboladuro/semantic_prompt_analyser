import { ScissorsLineDashed } from "lucide-react";
import { runsPastTheModels } from "@/analysis/longText";
import { Notice } from "./Notice";

/** Says so when messages are so long that the models only read the start of them. */
export function LongTextNote({ texts }: { texts: string[] }) {
  const count = texts.filter(runsPastTheModels).length;
  if (count === 0) return null;
  return (
    <Notice icon={ScissorsLineDashed}>
      <span className="font-semibold">
        {texts.length === 1
          ? "This message is very long."
          : `${count} of ${texts.length} messages ${count === 1 ? "is" : "are"} very long.`}
      </span>{" "}
      The models stop after about 2,000 characters, so anything past that is not in the scores.
    </Notice>
  );
}
