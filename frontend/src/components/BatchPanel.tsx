"use client";

import { useMemo, useRef, useState } from "react";
import {
  MAX_MESSAGES,
  analyseInChunks,
  type BatchModels,
  type BatchResult,
} from "@/analysis/batch";
import { besideFirst, besideMessages, NOTHING_BESIDE, type Beside } from "@/analysis/beside";
import { breakDown } from "@/analysis/breakdown";
import type { Grouping } from "@/analysis/grouping";
import { describeLoad, messagesFromFile, messagesFromLines } from "@/analysis/loadFile";
import { MIN_THEME_SIZE } from "@/analysis/themes";
import { buildTimeline } from "@/analysis/timeline";
import { BatchDownloads } from "./BatchDownloads";
import { BatchProgress } from "./BatchProgress";
import { BatchResults } from "./BatchResults";
import { BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_REVIEWS, EXAMPLE_REVIEWS_BESIDE, EXAMPLES_NOTE } from "./examples";
import { ExamplesButton } from "./ExamplesButton";
import { GroupSplit } from "./GroupSplit";
import { OverTime } from "./OverTime";
import { ThemePanel, type ThemePanelProps } from "./ThemePanel";
import { UploadButton } from "./UploadButton";
import { useFirstOpen } from "./useFirstOpen";

const EXAMPLE_INPUT = EXAMPLE_REVIEWS.join("\n");

interface Props extends BatchModels, Pick<ThemePanelProps, "embed" | "groupByMeaning"> {
  /** Whether this tab is showing and the models are ready for its examples. */
  open?: boolean;
}

export function BatchPanel({ open = false, classify, readEmotions, embed, groupByMeaning }: Props) {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<BatchResult[] | null>(null);
  /** Kept with the results it was found in, because grouping can finish after they are replaced. */
  const [grouped, setGrouped] = useState<{ results: BatchResult[]; grouping: Grouping } | null>(
    null,
  );
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** What came beside the messages in the box, until the box is edited and they no longer line up. */
  const [beside, setBeside] = useState(NOTHING_BESIDE);
  /** What came beside the messages that were scored, which outlives later edits to the box. */
  const [scoredBeside, setScoredBeside] = useState(NOTHING_BESIDE);
  const [splitBy, setSplitBy] = useState<string | null>(null);
  /** How many messages the last run was asked to score, when it was stopped before the end. */
  const [stoppedShortOf, setStoppedShortOf] = useState<number | null>(null);
  const stopper = useRef<AbortController | null>(null);
  /** Goes up when the messages are replaced, so scoring that finishes late can tell. */
  const edition = useRef(0);

  const lines = messagesFromLines(input);
  const messages = lines.slice(0, MAX_MESSAGES);
  const running = done !== null;
  const grouping = grouped && grouped.results === results ? grouped.grouping : null;
  const timeline = useMemo(
    () => (results && scoredBeside.days ? buildTimeline(results, scoredBeside.days) : null),
    [results, scoredBeside],
  );
  const breakdown = useMemo(() => {
    const { columns } = scoredBeside;
    const chosen = columns.find(({ column }) => column === splitBy) ?? columns[0];
    return results && chosen ? breakDown(results, chosen) : null;
  }, [results, scoredBeside, splitBy]);

  const replaceInput = (text: string, itsBeside = NOTHING_BESIDE) => {
    edition.current += 1;
    stopper.current?.abort();
    setInput(text);
    setNote(null);
    setBeside(itsBeside);
    setResults(null);
    setScoredBeside(NOTHING_BESIDE);
    setStoppedShortOf(null);
  };

  const loadFile = async (file: File) => {
    setError(null);
    try {
      const loaded = await messagesFromFile(file);
      replaceInput(loaded.messages.join("\n"), besideMessages(loaded));
      setNote(describeLoad(file.name, loaded));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The file could not be read.");
    }
  };

  const run = async (texts: string[], itsBeside: Beside) => {
    setError(null);
    setDone(0);
    setStoppedShortOf(null);
    stopper.current = new AbortController();
    const started = edition.current;
    try {
      const scored = await analyseInChunks(
        texts,
        { classify, readEmotions },
        setDone,
        stopper.current.signal,
      );
      // A file can finish loading in the meantime, and then these are not its scores.
      if (edition.current !== started) return;
      setResults(scored);
      setScoredBeside(besideFirst(scored.length, itsBeside));
      setStoppedShortOf(scored.length < texts.length ? texts.length : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The batch could not be analysed.");
    } finally {
      setDone(null);
    }
  };

  const runExamples = () => {
    replaceInput(EXAMPLE_INPUT, EXAMPLE_REVIEWS_BESIDE);
    setNote(EXAMPLES_NOTE);
    run(EXAMPLE_REVIEWS, EXAMPLE_REVIEWS_BESIDE);
  };
  useFirstOpen(open, () => {
    if (!input) runExamples();
  });

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-4">
        <textarea
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setNote(null);
            setBeside(NOTHING_BESIDE);
            // Results outlive an edit, but scores for made up messages would pass for the visitor's own.
            if (input === EXAMPLE_INPUT) setResults(null);
          }}
          onFocus={(event) => {
            if (input === EXAMPLE_INPUT) event.target.select();
          }}
          placeholder={
            "Paste one message per line...\nLoved the new update\nStill waiting on a refund"
          }
          rows={6}
          readOnly={running}
          aria-label="Messages to analyse, one per line"
          className="w-full resize-y max-sm:h-28 bg-transparent leading-relaxed text-ink placeholder:text-muted focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => run(messages, beside)}
            disabled={messages.length === 0 || running}
            className={BUTTON}
          >
            {running
              ? `Analysing ${done} of ${messages.length}`
              : `Analyse ${messages.length} ${messages.length === 1 ? "message" : "messages"}`}
          </button>
          <ExamplesButton disabled={running} onClick={runExamples} />
          <UploadButton
            files="a .csv or .txt file"
            accept=".csv,.txt,text/csv,text/plain"
            disabled={running}
            onFile={loadFile}
          />
          <p className="text-xs text-muted sm:ml-auto">
            {lines.length > MAX_MESSAGES
              ? `That is ${lines.length} messages. Only the first ${MAX_MESSAGES} are scored at a time.`
              : `Up to ${MAX_MESSAGES}, one per line. Read in your browser, never uploaded.`}
          </p>
        </div>
        {running && (
          <BatchProgress
            done={done}
            total={messages.length}
            onStop={() => stopper.current?.abort()}
          />
        )}
        {note && (
          <p role="status" className="text-sm text-soft">
            {note}
          </p>
        )}
        {results && stoppedShortOf && (
          <p role="status" className="text-sm text-soft">
            Stopped after {results.length} of {stoppedShortOf} messages. Everything below covers
            those {results.length}.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </Card>

      {results && (
        <BatchResults
          results={results}
          actions={
            <BatchDownloads
              results={results}
              days={scoredBeside.days}
              columns={scoredBeside.columns}
              themes={grouping?.themes ?? null}
              timeline={timeline}
              breakdown={breakdown}
            />
          }
        />
      )}
      {breakdown && (
        <GroupSplit
          breakdown={breakdown}
          columns={scoredBeside.columns.map(({ column }) => column)}
          onColumn={setSplitBy}
        />
      )}
      {timeline && <OverTime timeline={timeline} />}
      {results && results.length >= MIN_THEME_SIZE && (
        <ThemePanel
          results={results}
          grouping={grouping}
          onGrouping={(found) => setGrouped({ results, grouping: found })}
          embed={embed}
          groupByMeaning={groupByMeaning}
        />
      )}
    </div>
  );
}
