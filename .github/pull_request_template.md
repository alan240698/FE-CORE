<!-- Read CONTRIBUTING.md before opening a PR. Commit messages must follow Conventional
     Commits (enforced by the commit-msg hook) - the PR title should follow a similar
     format. -->

## What changed, and why

<!-- Describe the root cause if this is a bug fix, not just "fix bug X". If this PR
     EDITS packages/core DIRECTLY (instead of extending it via injectEndpoints()/a new
     AuthStrategy), explain why it couldn't be done as an extension - see
     packages/core/CLAUDE.md. -->

## How was this verified

<!-- Real commands you ran, not "looks fine". For a change touching basePath/headers/
     Multi-Zones, verify against a real standalone server (see CONTRIBUTING.md's
     "Before opening a Pull Request" section) - next start is NOT reliable enough for
     this. -->

- [ ] `pnpm run lint && pnpm run type-check && pnpm run test && pnpm run build`
- [ ] `pnpm run depcruise` (0 boundary/circular-dependency violations)
- [ ] `pnpm exec prettier --check .`
- [ ] If you edited `modules.config.ts`/`environments.config.ts`/`feature-flags.config.ts`:
      ran `pnpm run generate-infra` and committed the generated files
- [ ] If you added a feature flag: it has a real consumer + a test for both states (not
      a flag "left in place for later")
- [ ] If this PR calls an external (Laravel) API: the response is validated with Zod
      (`transformResponse`), not just a static `as T` cast

## Blast radius

<!-- Just one app/module, or a change to shared packages/? If shared, CODEOWNERS will
     automatically require review from @archetype-group/frontend-platform. -->
