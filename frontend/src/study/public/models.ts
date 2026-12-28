import { MODELS, type Model } from "@/agent/models";
import studyModels from "../models.json";

/** The models of the first study, with the newer ones the lab has picked up since. */
export const PUBLIC_MODELS: Model[] = [
  ...studyModels,
  ...MODELS.filter(({ id }) => studyModels.every((model) => model.id !== id)),
];
