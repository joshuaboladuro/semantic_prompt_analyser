import type { AgentMessage } from "./messages";
import type { AgentResponse, RestingReason } from "./protocol";

const ROUTE = "/api/agent";
const UNREACHABLE = { status: "resting", reason: "unavailable" } as const;

/** Asks whether the AI features are switched on, without spending a call. Null when they are. */
export async function restingReason(): Promise<RestingReason | null> {
  try {
    const answer = await (await fetch(ROUTE)).json();
    return answer.status === "ready" ? null : (answer.reason ?? "unavailable");
  } catch {
    return "unavailable";
  }
}

/** Posts to one of the AI routes. Anything but an answer from the route itself counts as resting. */
export async function askRoute<T extends { status: string }>(
  route: string,
  body: unknown,
): Promise<T | typeof UNREACHABLE> {
  try {
    const response = await fetch(route, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const answer = await response.json();
    // The host puts its own errors in JSON too, with no status in them.
    return typeof answer?.status === "string" ? answer : UNREACHABLE;
  } catch {
    // A dropped connection or an error page instead of JSON both mean the route is not answering.
    return UNREACHABLE;
  }
}

/** Sends the conversation so far and returns the model's next turn. */
export function sendTurn(messages: AgentMessage[], model: string): Promise<AgentResponse> {
  return askRoute<AgentResponse>(ROUTE, { model, messages });
}
