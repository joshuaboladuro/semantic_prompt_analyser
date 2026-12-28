import { env, pipeline } from "@huggingface/transformers";
import { shareGroup, type LabelGroup } from "../src/analysis/labels";

/** The app's own label model, read from the files the browser downloads. */
export async function openLabeller() {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const label = await pipeline("zero-shot-classification", "labels", { dtype: "fp32" });
  return (texts: string[], groups: LabelGroup[]) =>
    Promise.all(
      texts.map((text) => Promise.all(groups.map((group) => shareGroup(label, text, group)))),
    );
}
