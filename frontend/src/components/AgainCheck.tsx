import again from "@/study/public/again-summary.json";
import { PUBLIC_MODELS } from "@/study/public/models";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { asked, scores } = again;
const nameOf = (wanted: string) => PUBLIC_MODELS.find(({ id }) => id === wanted)!.name;
const steadiest = scores[0];
const shakiest = scores[scores.length - 1];

/** Shows how often each model gave the same answer after the options were moved. */
export function AgainCheck() {
  return (
    <EvalDetail
      title="Do they give the same answer twice?"
      finding={
        <>
          All {scores.length} models were asked {asked.toLocaleString("en-GB")} of the public
          questions again, with every option in a different place. {nameOf(steadiest.id)} stayed
          with the same option {percent(steadiest.same)} of the time, and {nameOf(shakiest.id)} did{" "}
          {percent(shakiest.same)} of the time.
        </>
      }
      note={
        <>
          A model that knows the answer should not care which letter it sits behind. Some changes
          are chance rather than the move, because a model can also change its mind when nothing
          moves. Staying the same is not the same as being right.
        </>
      }
    >
      <ShareList
        name="Same option both times"
        shares={scores.map(({ id, same }): [string, number] => [nameOf(id), same])}
      />
    </EvalDetail>
  );
}
