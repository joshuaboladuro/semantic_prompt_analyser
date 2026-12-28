import type { Metadata } from "next";
import Link from "next/link";
import { BUTTON, QUIET_BUTTON } from "@/components/buttonStyle";
import { REPO_URL } from "@/components/links";

const TITLE = "Semantic Prompt Analyser: the full tour";
const DESCRIPTION =
  "A two minute video of every tab: scoring a message, comparing, batches, search, chat, racing open and closed models, and a language study.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/demo" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/demo", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/** What the captions say, for anyone who cannot see the video. */
const PARTS = [
  { name: "Message", shows: "a message scored as it is typed, and the words that moved the score" },
  { name: "Compare", shows: "two versions side by side, and whether they make the same point" },
  { name: "Batch", shows: "thirty messages split by team, over time and into themes" },
  { name: "Search", shows: "messages found by meaning, not by matching words" },
  { name: "Chat", shows: "a rewrite by an open model, measured in the browser" },
  { name: "Model lab", shows: "two open models and a closed one answering the same question" },
  { name: "Study", shows: "how twenty models did on 64 questions about language" },
];

/** Always dark, to match the video. */
export default function DemoPage() {
  return (
    <main className="dark min-h-screen bg-page text-ink">
      {/* The strip kept for a scrollbar shows the body, which is light for most visitors. */}
      <style>{"body { background: #111110; }"}</style>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Semantic Prompt Analyser
        </h1>
        <p className="mt-2 text-soft">
          Every tab in two minutes, recorded in the real app. There is no sound.
        </p>
        <video
          controls
          playsInline
          preload="metadata"
          poster="/video/tour.jpg"
          width={1920}
          height={1080}
          aria-label="A tour of the app with written captions. The list below says what each part shows."
          className="mt-6 h-auto w-full rounded-xl border border-line bg-surface"
        >
          <source src="/video/tour.mp4" type="video/mp4" />
          <a href="/video/tour.mp4">Download the video</a>
        </video>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className={BUTTON}>
            Try it yourself
          </Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={QUIET_BUTTON}>
            Source on GitHub
          </a>
        </div>
        <h2 className="mt-10 font-semibold">What it shows</h2>
        <ul className="mt-3 space-y-2 text-sm text-soft">
          {PARTS.map(({ name, shows }) => (
            <li key={name}>
              <span className="font-medium text-ink">{name}:</span> {shows}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-xs text-muted">
          The messages are made up and the results are real. Waiting has been cut out.
        </p>
      </div>
    </main>
  );
}
