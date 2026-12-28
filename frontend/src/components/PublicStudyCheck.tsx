import summary from "@/study/public/summary.json";
import { TWEET_SKILLS } from "@/study/public/tweets";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { asked, scores, skills } = summary;
const [best] = scores;
const bestOpen = scores.find(({ model }) => model.openWeights)!;

const bySkill = skills
  .map((skill, index): [string, number] => [
    skill,
    scores.reduce((total, score) => total + score.bySkill[index], 0) / scores.length,
  ])
  .sort(([, a], [, b]) => a - b);
const [[hardest, hardestShare]] = bySkill;

/** Shows what a large set of public questions says about the same models. */
export function PublicStudyCheck() {
  return (
    <EvalDetail
      title="How do they do on questions that people labelled?"
      finding={
        <>
          {scores.length} models answered {asked.toLocaleString("en-GB")} public questions each,
          including {((asked / skills.length) * TWEET_SKILLS.length).toLocaleString("en-GB")} about
          real tweets. {best.model.name} got {percent(best.right)} right, and the best with open
          weights, {bestOpen.model.name}, got {percent(bestOpen.right)}. {hardest} was hardest, with{" "}
          {percent(hardestShare)} right across all of them.
        </>
      }
      note={
        <>
          People often disagree on labels like these, so some of the misses are not clear mistakes.
          The sets are public, and a model may have met some of them while it was trained.
        </>
      }
    >
      <ShareList name="Right, by skill" shares={bySkill} />
    </EvalDetail>
  );
}
