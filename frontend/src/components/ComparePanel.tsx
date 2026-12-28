"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import type { ModelStatus } from "@/analysis/client";
import { compareScores, describeChange } from "@/analysis/compare";
import type { LabelGroup } from "@/analysis/labels";
import { looksForeign } from "@/analysis/language";
import { describeNegation } from "@/analysis/negation";
import { formatPoints, formatTenths } from "@/analysis/percent";
import type { Scores, SentimentResult } from "@/analysis/types";
import { useLiveSentiment } from "@/analysis/useLiveSentiment";
import { useSameClaim } from "@/analysis/useSameClaim";
import { useSimilarity } from "@/analysis/useSimilarity";
import { QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { ChangeTrack } from "./ChangeTrack";
import { ClaimCheck } from "./ClaimCheck";
import { EmojiNote } from "./EmojiNote";
import { EXAMPLE_PAIR } from "./examples";
import { ExamplesButton } from "./ExamplesButton";
import { LABEL_STYLE } from "./labelStyle";
import { LanguageNote } from "./LanguageNote";
import { Meter } from "./Meter";
import { OutOfDate } from "./OutOfDate";
import { ResultCard } from "./ResultCard";
import { Section } from "./Section";
import { useFirstOpen } from "./useFirstOpen";
import { VersionDiff } from "./VersionDiff";

interface Props {
  /** Whether this tab is the one showing. */
  open?: boolean;
  status: ModelStatus;
  classify: (texts: string[]) => Promise<Scores[]>;
  embed: (texts: string[]) => Promise<number[][]>;
  shareLabels: (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;
  labelStatus: ModelStatus;
}

const MAX_LENGTH = 2000;

/** What the difference is waiting for: the second version, the model or its scores. */
function waitingFor(status: ModelStatus, bothWritten: boolean): string {
  if (!bothWritten) {
    return "Write two versions of a message to see how the wording changes the score.";
  }
  if (status.phase === "error") {
    return "The model did not load. Choose try again at the top of the page and both versions will be scored.";
  }
  return status.phase === "loading"
    ? "Both versions will be scored as soon as the model has loaded."
    : "Scoring both versions...";
}

export function ComparePanel({
  open = false,
  status,
  classify,
  embed,
  shareLabels,
  labelStatus,
}: Props) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const firstResult = useLiveSentiment(first, classify).result?.overall;
  const secondResult = useLiveSentiment(second, classify).result?.overall;
  const firstChanged = firstResult !== undefined && firstResult.text !== first.trim();
  const secondChanged = secondResult !== undefined && secondResult.text !== second.trim();
  const closeness = useSimilarity(first, second, embed);
  const claim = useSameClaim(firstResult?.text, secondResult?.text, shareLabels);

  const swap = () => {
    setFirst(second);
    setSecond(first);
  };
  const showExample = () => {
    setFirst(EXAMPLE_PAIR.first);
    setSecond(EXAMPLE_PAIR.second);
  };
  useFirstOpen(open, () => {
    if (!first && !second) showExample();
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Card className="space-y-6">
          <CompareInput
            name="First version"
            value={first}
            example={EXAMPLE_PAIR.first}
            onChange={setFirst}
          />
          {firstResult && <Version result={firstResult} changed={firstChanged} />}
        </Card>
        <Card className="space-y-6">
          <CompareInput
            name="Second version"
            value={second}
            example={EXAMPLE_PAIR.second}
            onChange={setSecond}
          />
          {secondResult && <Version result={secondResult} changed={secondChanged} />}
        </Card>
      </div>
      <div className="flex justify-center gap-2">
        <ExamplesButton onClick={showExample} />
        <button
          type="button"
          onClick={swap}
          disabled={!first && !second}
          aria-label="Swap the two versions"
          title="Swap the two versions"
          className={QUIET_BUTTON}
        >
          <ArrowLeftRight size={16} aria-hidden />
          Swap
        </button>
      </div>

      <Card aria-label="Difference">
        {firstResult && secondResult ? (
          <OutOfDate when={firstChanged || secondChanged} className="space-y-7">
            <p className="text-xl font-medium leading-snug text-ink">
              {describeChange(firstResult.scores, secondResult.scores)}
            </p>
            <ChangeTable before={firstResult.scores} after={secondResult.scores} />
            <VersionDiff first={firstResult.text} second={secondResult.text} />
            <div className="grid gap-x-10 gap-y-7 lg:grid-cols-2">
              {closeness !== null && <Closeness value={closeness} />}
              <ClaimCheck
                requested={claim.requested}
                onRequest={claim.request}
                likelihood={claim.likelihood}
                hint={describeNegation(firstResult.text, secondResult.text)}
                status={labelStatus}
              />
            </div>
          </OutOfDate>
        ) : (
          <p className="text-center text-sm text-muted">
            {waitingFor(status, Boolean(first.trim() && second.trim()))}
          </p>
        )}
      </Card>
    </div>
  );
}

interface InputProps {
  name: string;
  value: string;
  /** Replaced by the first key pressed, instead of being added to. */
  example: string;
  onChange: (value: string) => void;
}

function CompareInput({ name, value, example, onChange }: InputProps) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{name}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => {
          if (value === example) event.target.select();
        }}
        placeholder="Type or paste a message..."
        rows={3}
        maxLength={MAX_LENGTH}
        className="mt-2 w-full resize-none bg-transparent text-lg leading-relaxed text-ink placeholder:text-muted focus:outline-none"
      />
    </label>
  );
}

function Version({ result, changed }: { result: SentimentResult; changed: boolean }) {
  return (
    <OutOfDate when={changed} className="space-y-6">
      <ResultCard result={result} />
      <LanguageNote foreign={Number(looksForeign(result.text))} total={1} />
      <EmojiNote texts={[result.text]} />
    </OutOfDate>
  );
}

function Closeness({ value }: { value: number }) {
  return (
    <Section
      title={
        <>
          Close in meaning: <span className="tabular-nums">{value.toFixed(3)}</span>
        </>
      }
      info="Cosine similarity between the sentence embeddings of the two versions. It follows what people think of as the same meaning quite well, but opposites score just as high, because they are about the same thing. The check beside it is for that."
    >
      <Meter value={value} />
    </Section>
  );
}

function ChangeTable({ before, after }: { before: Scores; after: Scores }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">From the first version to the second</caption>
      <thead className="text-xs text-muted">
        <tr>
          <th className="pb-2 font-medium">Label</th>
          <th className="pb-2 text-right font-medium">First</th>
          <th className="pb-2 text-right font-medium">Second</th>
          <th className="pb-2 text-right font-medium">Change</th>
        </tr>
      </thead>
      {compareScores(before, after).map(({ label, beforeTenths, afterTenths, changeTenths }) => (
        <tbody key={label} className="border-t border-line tabular-nums text-soft">
          <tr>
            <th className={`pt-3 font-medium ${LABEL_STYLE[label].text}`}>
              {LABEL_STYLE[label].name}
            </th>
            <td className="pt-3 text-right">{formatTenths(beforeTenths)}</td>
            <td className="pt-3 text-right">{formatTenths(afterTenths)}</td>
            <td className="pt-3 text-right font-semibold text-ink">
              {formatPoints(changeTenths / 1000)}
            </td>
          </tr>
          <tr aria-hidden>
            <td colSpan={4} className="pt-1.5 pb-3">
              <ChangeTrack
                beforeTenths={beforeTenths}
                afterTenths={afterTenths}
                color={LABEL_STYLE[label].color}
              />
            </td>
          </tr>
        </tbody>
      ))}
    </table>
  );
}
