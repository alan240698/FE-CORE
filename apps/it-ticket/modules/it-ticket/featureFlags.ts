import { z } from "zod";
import { featureFlagDefaults } from "../../../../feature-flags.config";

const BooleanFlag = z.enum(["true", "false"]).transform((v) => v === "true");

/**
 * Parsed on every call (cheap) so tests can flip the flag with vi.stubEnv().
 * Falls back to feature-flags.config.ts's default - no second hardcoded copy.
 */
export function isTicketStatusFilterEnabled(): boolean {
  return BooleanFlag.parse(
    process.env.NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER ??
      featureFlagDefaults.NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER,
  );
}
