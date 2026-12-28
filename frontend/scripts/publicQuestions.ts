import {
  drawEvenly,
  seededRandom,
  shuffled,
  toQuestion,
  type Draft,
  type Random,
} from "../src/study/public/pick";
import type { Question } from "../src/study/study";
import { download } from "./labelled";

const SEED = 2026;
const PER_SKILL = 1000;

const GITHUB = "https://raw.githubusercontent.com";
const TWEETS = `${GITHUB}/cardiffnlp/tweeteval/4fbd22cd78421f05b1ecdb4fc5725bc7a7bd8f66/datasets`;
const PRONOUNS = `${GITHUB}/google-research-datasets/gap-coreference/83135f26025cdd705c04f77e940d0c9201116b80/gap-test.tsv`;
const REPLIES = `${GITHUB}/google-research-datasets/circa/02ad965518ab2fbd8bb24463d312ebb03bac5368/circa-data.tsv`;
const OPPOSITES = `${GITHUB}/dmlls/cannot-dataset/3b94fb51fcf8e642ea28cdc065805d1d3da3247f/datasets/antonym-substitution/original/SemAntoNeg_v1.0.json`;
const METAPHORS = `${GITHUB}/nightingal3/Fig-QA/fb638f847fb6ef0f336c6f6fd71a3a5311d0b48b/data/filtered/dev.csv`;
const REQUESTS = `${GITHUB}/clinc/oos-eval/828f8093932c8fe6ca7936c3d2e52903b1c523de/data`;

/** A question with the label people gave it, so every label can be drawn as often. */
interface Labelled extends Draft {
  label: string;
}

type Source = (random: Random) => Promise<Labelled[]>;

const toLines = (file: string) => file.trimEnd().split(/\r?\n/);
const toRows = (file: string) =>
  toLines(file)
    .slice(1)
    .map((line) => line.split("\t"));

const others = (names: string[], right: string) => names.filter((name) => name !== right);

function tweets(task: string, question: string, names: string[], part = "test"): Source {
  return async (random) => {
    const [texts, labels] = await Promise.all(
      [`${part}_text.txt`, `${part}_labels.txt`].map(async (file) =>
        toLines(await download(`${TWEETS}/${task}/${file}`)),
      ),
    );
    return texts.map((text, index) => {
      const label = names[Number(labels[index])];
      const wrong = shuffled(others(names, label), random).slice(0, 2);
      return { label, text: text.trim(), question, options: [label, ...wrong] };
    });
  };
}

const NEITHER = "Neither of them";

const pronouns: Source = async () =>
  toRows(await download(PRONOUNS))
    // An asterisk stands for a letter that was lost when the set was saved.
    .filter(([, text, , , a, , , b]) => !text.includes("*") && !a.includes(b) && !b.includes(a))
    .map(([, text, pronoun, offset, a, , isA, b, , isB]) => {
      const start = Number(offset);
      const marked = `${text.slice(0, start)}[${pronoun}]${text.slice(start + pronoun.length)}`;
      const right = isA === "TRUE" ? a : isB === "TRUE" ? b : NEITHER;
      return {
        label: right === a ? "a" : right === b ? "b" : "neither",
        text: marked,
        question: `Who does the word in square brackets, [${pronoun}], refer to?`,
        options: [right, ...others([a, b, NEITHER], right)],
      };
    });

const REPLY_MEANINGS: Record<string, string> = {
  Yes: "Yes",
  No: "No",
  "Yes, subject to some conditions": "Yes, but only on some conditions",
};

const replies: Source = async () =>
  toRows(await download(REPLIES))
    .filter(([, , , , , , meaning]) => meaning in REPLY_MEANINGS)
    .map(([, context, asked, , replied, , meaning]) => {
      const right = REPLY_MEANINGS[meaning];
      return {
        label: meaning,
        text: `${context} X asks: "${asked}" Y replies: "${replied}"`,
        question: "What does Y's reply mean?",
        options: [right, ...others(Object.values(REPLY_MEANINGS), right)],
      };
    });

const opposites: Source = async () =>
  toLines(await download(OPPOSITES))
    .map((line): { input: string; sentences: string[]; label: number } => JSON.parse(line))
    .filter(({ sentences }) => new Set(sentences).size === 3)
    .map(({ input, sentences, label }) => ({
      label: "same meaning",
      text: input,
      question: "Which of these means the same thing?",
      options: [sentences[label], ...others(sentences, sentences[label])],
    }));

/** Splits a line of a CSV file, where a cell with a comma in it is in quotes. */
const toCells = (line: string) =>
  Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g), ([, quoted, plain]) =>
    quoted === undefined ? plain : quoted.replaceAll('""', '"'),
  );

const metaphors: Source = async () =>
  toLines(await download(METAPHORS))
    .slice(1)
    .map(toCells)
    .map(([text, first, second, answer]) => ({
      label: answer,
      text,
      question: "What does this mean?",
      options: answer === "0" ? [first, second] : [second, first],
    }));

const requests: Source = async (random) => {
  const [data, groups] = await Promise.all(
    ["data_full.json", "domains.json"].map((file) => download(`${REQUESTS}/${file}`)),
  );
  const { test }: { test: string[][] } = JSON.parse(data);
  const domains: Record<string, string[]> = JSON.parse(groups);
  const readable = (intent: string) => intent.replaceAll("_", " ");
  return test.map(([text, intent]) => {
    const related = Object.values(domains).find((intents) => intents.includes(intent))!;
    const wrong = shuffled(others(related, intent), random).slice(0, 2);
    return {
      label: intent,
      text,
      question: "What is this person asking about?",
      options: [intent, ...wrong].map(readable),
    };
  });
};

const EMOJIS = Array.from("❤😍😂💕🔥😊😎✨💙😘📷🇺🇸☀💜😉💯😁🎄📸😜");

const irony = (part?: string) =>
  tweets("irony", "Is the writer of this tweet being ironic?", ["No", "Yes"], part);
const offence = (part?: string) =>
  tweets("offensive", "Would most people find this tweet offensive?", ["No", "Yes"], part);

/** What each skill is measured with. Every set was labelled or written by people. */
const SOURCES: Record<string, Source> = {
  Sentiment: tweets("sentiment", "How does the writer of this tweet feel overall?", [
    "Negative",
    "Neutral",
    "Positive",
  ]),
  Emotion: tweets("emotion", "Which emotion comes through most in this tweet?", [
    "Anger",
    "Joy",
    "Optimism",
    "Sadness",
  ]),
  Irony: irony(),
  "Who is meant": pronouns,
  "Indirect replies": replies,
  Opposites: opposites,
  Metaphors: metaphors,
  Requests: requests,
  Emoji: tweets(
    "emoji",
    "The emoji was taken out of this tweet. Which one did the writer use?",
    EMOJIS,
  ),
  "Offensive or not": offence(),
};

/** More tweets from the same people, for the sets with too few to draw from. */
const SPARE: Record<string, Source> = {
  Irony: irony("val"),
  "Offensive or not": offence("val"),
};

/** Draws the same questions every time, as many for each skill. */
export async function drawQuestions(): Promise<Question[]> {
  const questions: Question[] = [];
  for (const [index, [skill, load]] of Object.entries(SOURCES).entries()) {
    const random = seededRandom(SEED + index);
    const seen = new Set<string>();
    const unseen = ({ text }: Labelled) => !seen.has(text) && seen.add(text);
    const all = (await load(random)).filter(unseen);
    const spare = await SPARE[skill]?.(seededRandom(SEED - 1 - index));
    const drawn = drawEvenly(all, ({ label }) => label, PER_SKILL, random, spare?.filter(unseen));
    questions.push(
      ...drawn.map(({ text, question, options }) =>
        toQuestion(skill, { text, question, options }, random),
      ),
    );
  }
  return questions;
}
