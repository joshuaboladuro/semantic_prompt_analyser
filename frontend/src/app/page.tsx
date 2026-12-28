import type { Metadata } from "next";
import { AppFooter } from "@/components/AppFooter";
import { SentimentApp } from "@/components/SentimentApp";

/**
 * A browser that translates the page swaps out text React still has to change, which crashes it.
 * This stops Chrome offering to, and the attribute below keeps the text out of reach.
 */
export const metadata: Metadata = { other: { google: "notranslate" } };

export default function Page() {
  return (
    <div translate="no" className="contents">
      <SentimentApp>
        <AppFooter />
      </SentimentApp>
    </div>
  );
}
