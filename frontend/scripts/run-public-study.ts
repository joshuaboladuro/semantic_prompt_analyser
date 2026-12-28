// Puts 2,000 public questions that people labelled to every model on the list, and saves the
// letters each one gave. The texts are downloaded and never saved, because some are tweets.
// Set MODEL_API_URL and MODEL_API_KEY, then: npm run study:public
// SPEND_LIMIT stops it before a new model once that many dollars are gone.
// Models that already have a full run in the results are left alone.
import { readFile, writeFile } from "node:fs/promises";
import { costInDollars, type Model } from "../src/agent/models";
import { PUBLIC_MODELS } from "../src/study/public/models";
import { answerKey, summarise, type PublicRun } from "../src/study/public/score";
import { median } from "../src/study/study";
import { drawQuestions } from "./publicQuestions";
import { runModel } from "./studyClient.mjs";

const RESULTS_FILE = "src/study/public/results.json";
const SUMMARY_FILE = "src/study/public/summary.json";
const AT_ONCE = 4;
/** More than this many turned away means something is set up wrong. */
const REFUSED_LIMIT = 0.05;
const LIMIT = Number(process.env.SPEND_LIMIT ?? 7);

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
  const questions = await drawQuestions();
  const answers = answerKey(questions);
  const skills = [...new Set(questions.map(({ skill }) => skill))];
  const runs = await readResults(answers);
  const waiting = PUBLIC_MODELS.filter(({ id }) => runs.every(({ model }) => model !== id));
  let spent = 0;

  async function runOne(model: Model) {
    const { letters, milliseconds, inputTokens, outputTokens } = await runModel(
      model.id,
      questions,
      { instructions: INSTRUCTIONS, allowRefusals: true },
    );
    const refused = letters.split("!").length - 1;
    if (refused > questions.length * REFUSED_LIMIT) {
      throw new Error(`${refused} questions were refused, so the run was not saved.`);
    }
    const tokens = { input: sum(inputTokens), output: sum(outputTokens) };
    spent += costInDollars(model, tokens);
    runs.push({
      model: model.id,
      letters,
      medianMilliseconds: median(milliseconds.filter((time) => time > 0)),
      inputTokens: tokens.input,
      outputTokens: tokens.output,
    });
    const ranOn = new Date().toISOString().slice(0, 10);
    await save(RESULTS_FILE, { ranOn, skills, answers, runs });
    const right = Array.from(letters).filter((letter, index) => letter === answers[index]).length;
    console.log(
      `${model.name}: ${right} of ${questions.length}, ${refused} refused, $${spent.toFixed(2)} so far`,
    );
  }

  async function work() {
    for (let model = waiting.shift(); model; model = waiting.shift()) {
      if (spent >= LIMIT) return console.log(`Stopped at the limit before ${model.name}`);
      await runOne(model).catch((error) => {
        console.error(`${model!.name} did not finish: ${error.message}`);
        process.exitCode = 1;
      });
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work));

  await save(
    SUMMARY_FILE,
    summarise(JSON.parse(await readFile(RESULTS_FILE, "utf8")), PUBLIC_MODELS),
  );
}

main();
