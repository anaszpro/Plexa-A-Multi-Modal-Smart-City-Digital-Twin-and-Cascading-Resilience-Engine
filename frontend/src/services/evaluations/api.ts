import { requestJson } from "@/services/api-client";
import { evaluationsSchema } from "./schema";

/** The results of the mobility model in every test, next to those of two baselines. */
export function fetchEvaluations(signal?: AbortSignal) {
  return requestJson("/evaluations", evaluationsSchema, { signal });
}
