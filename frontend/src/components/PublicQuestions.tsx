"use client";

import { useState } from "react";
import own from "@/study/public/own.json";
import summary from "@/study/public/summary.json";
import { TWEET_SKILLS } from "@/study/public/tweets";
import { Card } from "./Card";
import { Meter } from "./Meter";
import { Pill } from "./Pill";
import { formatDollars, formatSeconds } from "./raceFormat";
import { Section } from "./Section";
import { shadeFor } from "./shadeFor";
import { percent } from "./ShareList";

type Score = (typeof summary.scores)[number];

const { asked, scores, skills } = summary;
const count = (value: number) => value.toLocaleString("en-GB");
const perSkill = asked / skills.length;
const SENTIMENT = skills.indexOf("Sentiment");
const ownShare = own.right / own.asked;
const beaten = scores.filter(({ bySkill }) => bySkill[SENTIMENT] < ownShare).length;

const best = scores[0];
const bestOpen = scores.find(({ model }) => model.openWeights)!;

const FILTERS = [
  { id: "all", name: "All models", keep: () => true },
  { id: "open", name: "Open weights", keep: ({ model }: Score) => model.openWeights },
  { id: "closed", name: "Closed", keep: ({ model }: Score) => !model.openWeights },
];

const INFO = (
  <>
    {count(perSkill)} questions for each of {skills.length} skills, drawn by a fixed rule from
    public sets that people wrote or labelled, with the labels as evenly spread as they allow.{" "}
    {TWEET_SKILLS.length} of the skills use {count(perSkill * TWEET_SKILLS.length)} real tweets
    between them. Every model saw the same questions in the same order, once, and an answer without
    a letter counts as wrong. Guessing scores half on Irony, Metaphors and Offensive or not, and a
    third on the rest. The small range is where a score would likely land with other questions like
    these. Nemotron gave no letter on 130 questions, most likely because it ran out of room while
    still thinking. People do not always agree on labels like these, so nobody would score 100%, and
    a model may have met some of these public sets while it was trained.
  </>
);

/** How the models did on a large set of questions that people labelled. */
export function PublicQuestions() {
  const [filter, setFilter] = useState("all");
  const { keep } = FILTERS.find(({ id }) => id === filter) ?? FILTERS[0];

  return (
    <Card aria-label="Public questions">
      <Section title={`${count(asked)} questions people labelled`} info={INFO}>
        <p className="text-sm text-soft">
          {best.model.name} did best, with {percent(best.right)} right.{" "}
          {best !== bestOpen && (
            <>
              The best with open weights was {bestOpen.model.name}, with {percent(bestOpen.right)}
              .{" "}
            </>
          )}
          On the {count(own.asked)} sentiment tweets, this app&apos;s own 23 MB model got{" "}
          {percent(ownShare)} right, more than {beaten} of the {scores.length} language models. It
          was trained on tweets labelled the same way, which helps it here.
        </p>
        <div role="group" aria-label="Which models to show" className="mt-4 flex flex-wrap gap-2">
          {FILTERS.map(({ id, name }) => (
            <Pill key={id} pressed={filter === id} onClick={() => setFilter(id)}>
              {name}
            </Pill>
          ))}
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Public questions table"
          className="mt-4 overflow-x-auto"
        >
          <table className="w-full text-sm text-ink">
            <thead className="text-xs text-muted">
              <tr className="align-bottom">
                <th className="py-2 pr-3 text-left font-medium">Model</th>
                <th className="min-w-32 px-2 py-2 text-left font-medium">Answers right</th>
                {skills.map((skill) => (
                  <th key={skill} className="min-w-[3.6rem] px-0.5 py-2 text-center font-medium">
                    {skill}
                  </th>
                ))}
                <th className="px-2 py-2 text-right font-medium">Time</th>
                <th className="px-2 py-2 text-right font-medium">Cost of 1,000</th>
              </tr>
            </thead>
            <tbody>
              {scores.filter(keep).map((score) => (
                <ModelRow key={score.model.id} {...score} />
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Card>
  );
}

function ModelRow({ model, right, range, bySkill, medianMilliseconds, dollars }: Score) {
  const [low, high] = range;
  return (
    <tr className="border-t border-line transition-colors hover:bg-sunken">
      <th className="whitespace-nowrap py-2 pr-3 text-left font-medium">
        {model.name}
        <span className="block text-xs font-normal text-muted">
          {model.maker}, {model.openWeights ? "open weights" : "closed"}
        </span>
      </th>
      <td className="px-2 py-2 tabular-nums">
        <span className="mb-1.5 block whitespace-nowrap font-semibold">
          {percent(right)}{" "}
          <span className="text-xs font-normal max-sm:block text-muted">
            {percent(low)} to {percent(high)}
          </span>
        </span>
        <Meter value={right} />
      </td>
      {bySkill.map((share, index) => (
        <td key={skills[index]} className="p-0.5">
          <span
            className={`block rounded py-2 text-center text-xs tabular-nums ${shadeFor(share)}`}
          >
            {percent(share)}
          </span>
        </td>
      ))}
      <td className="px-2 py-2 text-right tabular-nums">{formatSeconds(medianMilliseconds)}</td>
      <td className="px-2 py-2 text-right tabular-nums">{formatDollars(dollars)}</td>
    </tr>
  );
}
