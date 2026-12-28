// Puts the public study's sentiment tweets to the app's own small model, so it can be set beside
// the language models. It needs no key: npm run study:own
import { writeFile } from "node:fs/promises";
import type { Label } from "../src/analysis/types";
import { openClassifier } from "./analysers";
import { drawQuestions } from "./publicQuestions";

const RESULTS_FILE = "src/study/public/own.json";

async function main() {
  const classify = await openClassifier();
  const questions = (await drawQuestions()).filter(({ skill }) => skill === "Sentiment");

  let letters = "";
  for (const { text, options } of questions) {
    const scores = await classify(text);
    const share = (option: string) => scores[option.toLowerCase() as Label];
    const best = options.reduce((top, option) => (share(option) > share(top) ? option : top));
    letters += "ABC"[options.indexOf(best)];
  }

  const right = questions.filter(({ answer }, index) => letters[index] === answer).length;
  const results = { ranOn: new Date().toISOString().slice(0, 10), asked: questions.length, right };
  await writeFile(RESULTS_FILE, `${JSON.stringify({ ...results, letters }, null, 2)}\n`);
  console.log(results);
}

main();
