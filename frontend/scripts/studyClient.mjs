// Asks a model the study questions, wherever MODEL_API_URL and MODEL_API_KEY point.
const BASE_URL = process.env.MODEL_API_URL?.replace(/\/+$/, "");
const TOKEN = process.env.MODEL_API_KEY ?? "none";
const LETTERS = ["A", "B", "C"];
const NO_ANSWER = "-";
/** Marks a question the provider would not pass on, such as a tweet its filter turned away. */
const REFUSED = { letter: "!", milliseconds: 0, inputTokens: 0, outputTokens: 0 };
const AT_ONCE = 6;
const ATTEMPTS = 6;
/** Without a limit, one lost reply would hold up the whole run. */
const LONGEST_WAIT_MS = 60_000;

const INSTRUCTIONS =
  "You will read a short text and a question about it with three options. Reply with the letter of the best option and nothing else.";

function toPrompt({ text, question, options }) {
  const choices = options.map((option, index) => `${LETTERS[index]}. ${option}`).join("\n");
  return `Text: ${text}\n\nQuestion: ${question}\n${choices}`;
}

// An emoji can come with a hidden character after it that only changes how it is drawn.
const plain = (text) => text.replaceAll("\uFE0F", "").trim();

/**
 * The letter a reply settles on, or the letter of the option it repeats word for word. A reply
 * with neither is marked as wrong.
 */
export function readLetter(reply, options) {
  const answer = plain(reply.replace(/^[\s\S]*<\/think>/, ""));
  const repeated = options.findIndex((option) => plain(option) === answer);
  if (repeated !== -1) return LETTERS[repeated];
  return answer.match(/(?:^|[^A-Za-z'])([ABC])(?![A-Za-z'])/)?.[1] ?? NO_ANSWER;
}

const oddReplies = new Map();

/** Prints the first few replies without a letter, to show whether the question is at fault. */
function noteOddReply(model, reason, reply) {
  const seen = oddReplies.get(model) ?? 0;
  oddReplies.set(model, seen + 1);
  if (seen < 4) console.log(`${model} gave no letter (${reason}): ${reply.slice(0, 80)}`);
}

async function askOnce(model, item, instructions) {
  if (!BASE_URL) throw new Error("Set MODEL_API_URL first.");
  const started = performance.now();
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(LONGEST_WAIT_MS),
    headers: { "content-type": "application/json", authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      ...(process.env.REASONING_EFFORT && { reasoning: { effort: process.env.REASONING_EFFORT } }),
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: toPrompt(item) },
      ],
    }),
  });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 160)}`);
    error.status = response.status;
    throw error;
  }
  const { choices, usage } = await response.json();
  const reply = choices[0].message.content ?? "";
  const letter = readLetter(reply, item.options);
  if (letter === NO_ANSWER) noteOddReply(model, choices[0].finish_reason, reply);
  return {
    letter,
    milliseconds: Math.round(performance.now() - started),
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
  };
}

/** A dropped connection has no status and is worth another try, like a busy server. */
const canRetry = ({ status }) => status === undefined || status === 429 || status >= 500;

async function ask(model, item, { instructions = INSTRUCTIONS, allowRefusals = false }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await askOnce(model, item, instructions);
    } catch (error) {
      if (allowRefusals && (error.status === 400 || error.status === 422)) return REFUSED;
      if (!canRetry(error) || attempt === ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

/** Puts every question to one model and keeps its letters in the order of the questions. */
export async function runModel(model, questions, settings = {}) {
  const replies = new Array(questions.length);
  let next = 0;
  async function work() {
    while (next < questions.length) {
      const index = next++;
      replies[index] = await ask(model, questions[index], settings);
    }
  }
  await Promise.all(Array.from({ length: settings.atOnce ?? AT_ONCE }, work));
  return {
    model,
    letters: replies.map((reply) => reply.letter).join(""),
    milliseconds: replies.map((reply) => reply.milliseconds),
    inputTokens: replies.map((reply) => reply.inputTokens),
    outputTokens: replies.map((reply) => reply.outputTokens),
  };
}
