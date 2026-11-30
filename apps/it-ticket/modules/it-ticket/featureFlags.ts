import { z } from "zod";
import { featureFlagDefaults } from "../../../../feature-flags.config";

const BooleanFlag = z.enum(["true", "false"]).transform((v) => v === "true");

/**
 * Re-validated on every call (cheap - a single enum parse) instead of cached at module
 * load, so tests can flip NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER between cases within
 * the same file via vi.stubEnv() - see TicketList.test.tsx.
 *
 * The fallback reads feature-flags.config.ts's own default directly instead of
 * hardcoding a 2nd copy of "true" here - this file used to have its own independent
 * "true" literal, kept in sync with the config file's default only by a doc comment
 * (no actual enforcement) - found during the DevOps/Deployment audit's hardcode sweep
 * (2026-11-30), the same drift-risk pattern as CFG-1 (see
 * audit-devops-deployment-2026-11-30.md, repo archetype-intranet-new).
 */
export function isTicketStatusFilterEnabled(): boolean {
  return BooleanFlag.parse(
    process.env.NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER ??
      featureFlagDefaults.NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER,
  );
}
