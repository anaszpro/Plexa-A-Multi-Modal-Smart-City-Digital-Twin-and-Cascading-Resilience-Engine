import { z } from "zod";

// The answer to GET /health, see backend/src/plexa/cascading/api.py.
export const backendHealthSchema = z.object({
  scenarios: z.record(
    z.string(),
    z.object({
      /** "ready", "assets_unavailable" or "initialization_failed". */
      state: z.string(),
      missing_assets: z.array(z.string()),
    }),
  ),
});

export type BackendHealth = z.infer<typeof backendHealthSchema>;
