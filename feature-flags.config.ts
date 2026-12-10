import { z } from "zod";
import { FEATURE_FLAG_PREFIX, assertEnvRecord, booleanString, parseConfig } from "./config/schemas";

/**
 * Single source of truth for each feature flag's DEFAULT (written into every app's
 * .env.example and Dockerfile by scripts/generate-infra.ts, and into CI by
 * scripts/print-env.ts). The code that reads a flag re-validates it at runtime.
 *
 * Names start with NEXT_PUBLIC_FEATURE_ (the browser needs them) and values are
 * "true"/"false". Add a flag only together with its first real reader and a test of
 * both states - an unread flag is dead code.
 */
const FeatureFlagsSchema = z
  .object({
    /** The ticket list's status filter (apps/it-ticket/modules/it-ticket/featureFlags.ts). */
    NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER: booleanString,
  })
  .strict();

export type FeatureFlagDefaults = z.infer<typeof FeatureFlagsSchema>;

export const featureFlagDefaults: FeatureFlagDefaults = parseConfig(
  "feature-flags.config.ts",
  FeatureFlagsSchema,
  {
    NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER: "true",
  },
);

assertEnvRecord("feature-flags.config.ts", "public", featureFlagDefaults);
for (const name of Object.keys(featureFlagDefaults)) {
  if (!name.startsWith(FEATURE_FLAG_PREFIX)) {
    throw new Error(`feature-flags.config.ts: "${name}" must start with ${FEATURE_FLAG_PREFIX}.`);
  }
}
