// Puts 10,000 public questions that people labelled to every model on the list, and saves the
// letters each one gave. The texts are downloaded and never saved, because half are tweets.
// Set MODEL_API_URL and MODEL_API_KEY, then: npm run study:public
// SPEND_LIMIT stops it once about that many dollars are gone. Answers are saved as they come in,
// so running it again only asks what is still missing.
// With --again it puts 100 questions of each skill a second time, with the options moved.
import { readFile, writeFile } from "node:fs/promises";
import { costInDollars, type Model } from "../src/agent/models";
import { moveOptions, pickAgain, summariseAgain } from "../src/study/public/again";
import { PUBLIC_MODELS } from "../src/study/public/models";
import { answerKey, summarise, type PublicRun } from "../src/study/public/score";
import { median } from "../src/study/study";
import { drawQuestions } from "./publicQuestions";
import { runModel } from "./studyClient.mjs";

const AGAIN = process.argv.includes("--again");
const FIRST_RESULTS_FILE = "src/study/public/results.json";
const RESULTS_FILE = AGAIN ? "src/study/public/again.json" : FIRST_RESULTS_FILE;
const SUMMARY_FILE = `src/study/public/${AGAIN ? "again-summary" : "summary"}.json`;
const MODELS_AT_ONCE = 10;
const QUESTIONS_AT_ONCE = 12;
const SAVE_EVERY = 240;
const NOT_ASKED = " ";
/** More than this many turned away means something is set up wrong. */
const REFUSED_LIMIT = 0.05;
const LIMIT = Number(process.env.SPEND_LIMIT ?? 30);

const INSTRUCTIONS =
  "You will read a short text and a question about it with a few options. Reply with the letter of the best option and nothing else.";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const save = (file: string, results: object) =>
  writeFile(file, `${JSON.stringify(results, null, 2)}\n`);

async function readResults(answers: string): Promise<PublicRun[]> {
  try {
    const saved = JSON.parse(await readFile(RESULTS_FILE, "utf8"));
    return saved.answers === answers ? saved.runs : [];
  } catch {
    return [];
  }
}

async function main() {
  const drawn = await drawQuestions();
  const skills = [...new Set(drawn.map(({ skill }) => skill))];
  const questions = AGAIN ? pickAgain(drawn, skills.length).map(moveOptions) : drawn;
  const answers = answerKey(questions);
  const options = questions.map((question) => question.options.length).join("");
  const runs = await readResults(answers);
  // The cheapest go first, so a limit cuts as few models short as it can.
  const waiting = [...PUBLIC_MODELS].sort((a, b) => a.outputPrice - b.outputPrice);
  let spent = 0;

  function runFor(model: Model): PublicRun {
    const saved = runs.find((run) => run.model === model.id);
    if (saved) return saved;
    const letters = NOT_ASKED.repeat(questions.length);
    const run = {
      model: model.id,
      letters,
      medianMilliseconds: 0,
      inputTokens: 0,
      outputTokens: 0,
    };
    runs.push(run);
    return run;
  }

  async function runOne(model: Model) {
    const run = runFor(model);
    const letters = Array.from(run.letters);
    const missing = letters.flatMap((letter, index) => (letter === NOT_ASKED ? [index] : []));
    const times: number[] = [];

    for (let start = 0; start < missing.length; start += SAVE_EVERY) {
      if (spent >= LIMIT) return console.log(`${model.name} stopped at the limit`);
      const batch = missing.slice(start, start + SAVE_EVERY);
      const replies = await runModel(
        model.id,
        batch.map((index) => questions[index]),
        { instructions: INSTRUCTIONS, allowRefusals: true, atOnce: QUESTIONS_AT_ONCE },
      );
      batch.forEach((index, i) => (letters[index] = replies.letters[i]));
      times.push(...replies.milliseconds.filter((time) => time > 0));
      const tokens = { input: sum(replies.inputTokens), output: sum(replies.outputTokens) };
      spent += costInDollars(model, tokens);
      run.letters = letters.join("");
      run.inputTokens += tokens.input;
      run.outputTokens += tokens.output;
      // A short run that only fills a gap says less about the speed than the one before it.
      if (times.length > questions.length / 2 || !run.medianMilliseconds) {
        run.medianMilliseconds = median(times);
      }
      const ranOn = new Date().toISOString().slice(0, 10);
      await save(RESULTS_FILE, { ranOn, skills, answers, ...(AGAIN && { options }), runs });
    }

    const refused = letters.filter((letter) => letter === "!").length;
    if (refused > questions.length * REFUSED_LIMIT) {
      console.error(`${model.name} was refused ${refused} questions, so check its set up.`);
      process.exitCode = 1;
    }
    const right = letters.filter((letter, index) => letter === answers[index]).length;
    console.log(
      `${model.name}: ${right} of ${questions.length}, ${refused} refused, $${spent.toFixed(2)} so far`,
    );
  }

  async function work() {
    for (let model = waiting.shift(); model; model = waiting.shift()) {
      await runOne(model).catch((error) => {
        console.error(`${model!.name} did not finish: ${error.message}`);
        process.exitCode = 1;
      });
    }
  }
  await Promise.all(Array.from({ length: MODELS_AT_ONCE }, work));
  if (runs.some(({ letters }) => letters.includes(NOT_ASKED))) {
    return console.log("Some questions are still to ask, so the summary was left as it was.");
  }

  const read = async (file: string) => JSON.parse(await readFile(file, "utf8"));
  const results = await read(RESULTS_FILE);
  const scores = AGAIN
    ? {
        ranOn: results.ranOn,
        asked: questions.length,
        scores: summariseAgain(await read(FIRST_RESULTS_FILE), results),
      }
    : summarise(results, PUBLIC_MODELS);
  await save(SUMMARY_FILE, scores);
}

main();
