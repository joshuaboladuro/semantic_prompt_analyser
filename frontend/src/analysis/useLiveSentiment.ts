"use client";

import { useEffect, useState } from "react";
import { splitSentences } from "./sentences";
import type { Analysis, Scores } from "./types";

export const DEBOUNCE_MS = 250;

type Classify = (texts: string[], signal?: AbortSignal) => Promise<Scores[]>;

async function analyse(text: string, classify: Classify, signal: AbortSignal): Promise<Analysis> {
  const sentences = splitSentences(text);
  const parts = sentences.length > 1 ? sentences : [];
  const [overall, ...perSentence] = await classify([text, ...parts], signal);
  return {
    overall: { text, scores: overall },
    sentences: parts.map((sentence, index) => ({ text: sentence, scores: perSentence[index] })),
  };
}

/**
 * Scores the text shortly after the visitor stops typing. Once the text changes, the scoring
 * of the old text is cancelled, so it cannot hold up the new one.
 */
export function useLiveSentiment(text: string, classify: Classify) {
  const [result, setResult] = useState<Analysis | null>(null);
  const [failure, setFailure] = useState<{ text: string; message: string } | null>(null);
  const trimmed = text.trim();

  useEffect(() => {
    if (!trimmed) {
      setResult(null);
      return;
    }

    const outOfDate = new AbortController();
    const timer = setTimeout(() => {
      analyse(trimmed, classify, outOfDate.signal).then(
        (analysis) => {
          if (outOfDate.signal.aborted) return;
          setResult(analysis);
          setFailure(null);
        },
        (reason: Error) => {
          if (!outOfDate.signal.aborted) setFailure({ text: trimmed, message: reason.message });
        },
      );
    }, DEBOUNCE_MS);

    return () => {
      outOfDate.abort();
      clearTimeout(timer);
    };
  }, [trimmed, classify]);

  // Clearing the failure in the effect would add a render to every key press, and React drops a
  // letter once 50 of those run back to back, which dictation and text expanders can cause.
  const error = failure?.text === trimmed ? failure.message : null;
  return { result, error };
}
