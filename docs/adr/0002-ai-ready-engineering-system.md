# ADR 0002 — Setting up the AI-Ready Engineering System (`.claude/`) + updating existing docs

**Date:** 2026-11-27
**Status:** Accepted — revisit when a 3rd business module exists.

## Context

Request: build a complete Engineering Standards/Conventions/AI Coding Rules system, so
any new developer or new AI session works to the same standard. The original request
proposed a fairly large set of ~17 `docs/*.md` files + a
`.claude/{rules,skills,commands,agents}/` tree.

**The most important finding of Phase 1 (research)**: most of this system **ALREADY
EXISTED**, it didn't need to be built from scratch — `CLAUDE.md` (root +
`packages/core/CLAUDE.md`), `docs/HANDBOOK.md` (18 sections, already with
rule+reasoning+correct/incorrect examples for most of the 9 "Coding Rules" groups the
original request listed), `docs/HOWTO.md`, `CONTRIBUTING.md`, a PR template,
`CODEOWNERS`, Husky (`commit-msg`/`pre-commit`/`pre-push`), `commitlint`, a CI with 8
hard gates (lint/type-check/test/build/E2E/depcruise/prettier/secret-scan) + 1 soft
gate with a documented reason (`pnpm audit`). The part that **genuinely didn't exist
yet**: the entire `.claude/` tree.

Some content in the existing system had gone **stale** (written before the deep
11-audit series on 2026-11-27 — some entries still said "not fixed yet"/"needs fixing
gradually" even though they'd since been fixed, and 1 "recommended, not yet
implemented" table where most items had since been implemented) — this has been
updated, see the "What changed" section below.

## Decision

### 1. Do NOT create 17 separate `docs/*.md` files — extend the 2 that already exist

`docs/HANDBOOK.md` already achieves exactly the "every rule has a rule + reasoning +
correct/incorrect example + exception" goal the original request asked for, across
16/18 sections that already map onto the 9 Coding Rules groups (Architecture,
TypeScript, Redux, Hooks, Components, Common & Constants, API & Security, Performance,
Testing). Splitting into 17 separate files would fragment one currently-consistent
source of information into many small files that can easily drift apart — exactly what
the original request's own "Don't create dozens of files with duplicated content" rule
forbids.

**Done instead of creating new files:**

- Expanded HANDBOOK.md §7 (State Management) into full Redux conventions (7.1–7.7:
  ownership, actions/reducers, selectors, async, common/shared, constants/status
  values, persistence) — covering exactly the "Redux Rules" group the original request
  wanted a dedicated `REDUX_CONVENTIONS.md` for.
- Added §19 (SEO & Web Standards for new modules) — short, because most of the classic
  SEO checklist doesn't apply to a 100% behind-auth app (audited separately, see
  `audit-seo-web-standards-2026-11-27.md`).
- Fixed every stale spot (section 4.4, section 9's incorrect example, the "not yet
  implemented" table at the end of the file).
- Added to `docs/HOWTO.md`: section 4 (a Redux slice from start to finish) + section 5
  (a new API endpoint) — turning the new theory added in HANDBOOK §7 into practice.

### 2. `.claude/rules/` — 6 files, not 11

The original request suggested 11 files (`general/architecture/typescript/redux/
hooks/components/api/security/performance/testing/constants`). Merged down to 6,
because at this project's scale (51 source files, 1 business module) many of these
groups have content so THIN that splitting them out would leave only a few lines each:

| Merged                                                            | Why                                                                                                                                                                                                |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hooks` + `components` → `components-and-hooks.md`                | Both are short, on the same topic ("when should a new UI abstraction be created")                                                                                                                  |
| `api` + `security` → `api-and-security.md`                        | In this project, API rules and security rules are nearly the same thing (every API rule carries a security reason with it — Zod validation, the 401 mutex, never calling `/auth/refresh` directly) |
| `typescript`/`performance`/`constants` → merged into `general.md` | Each group has only 1-2 genuinely specific rules at this scale (e.g. performance = "don't memoize without evidence", one sentence) — splitting them out would leave an almost-empty file           |

Kept separate: `architecture.md` (enough content, a path-scope clearly different from
`general`), `redux.md` (just got a deep audit, the most content, deserves its own file
per the original request), `testing.md` (a path-scope very different from the other
rules — applies to `*.test.ts(x)`/`*.spec.ts`, not application code).

### 3. `.claude/skills/` — 3 skills, not 9

Only create a skill with real value, per the original request's own "Only create
skills that are genuinely valuable":

| Created               | What was merged/dropped                                                                                                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feature-development` | Merged **bug-fix** into this one (one branch of the same workflow: "a bug fix needs reproduction first, skips most of planning, never skips reading the rules") — splitting it out would duplicate 80% of the content |
| `redux-development`   | Existed in the original request, kept separate since it just got a deep audit and has distinct content                                                                                                                |
| `code-review`         | Merged **testing**/**security-review** into this skill's checklist ("API/security check", "Test check" items) instead of 3 separate, overlapping skills                                                               |

**Not created**: `refactor` (merged into `feature-development`'s "Research" step —
finding a similar existing implementation, checking for duplication), `api-integration`
(merged into `redux-development`'s "Adding a new API endpoint" section, since in this
project API access always goes through RTK Query), `dependency-review` (too thin a
topic — only 1 real rule, `.claude/rules/general.md`'s item 9 is already enough, doesn't
need a whole separate skill for 1 rule).

### 4. `.claude/commands/` — 3 commands, not 8

`/feature`, `/redux-review`, `/review` — map 1:1 onto the 3 skills above. **Not
created**: `/bugfix` (lives inside `/feature`), `/refactor` (lives inside `/feature`),
`/test` (lives inside `/review`), `/security-check` (lives inside `/review`'s
API/security check) — avoiding N commands calling the same skill in different ways,
which would make "which command is actually right" confusing.

### 5. `.claude/agents/` — NOT created

The original request itself warned "Don't create too many agents if rules and skills
are already enough." At this project's scale (1 business module, no multiple parallel
review streams that need separate responsibilities), rules + skills are already
enough — adding specialized agents now (Architecture Reviewer, Security Reviewer...)
would be unused infrastructure, exactly the "dead abstraction" anti-pattern this
project has already had to clean up twice (`ticketSlice.statusFilter`, `httpClient`).
**When to revisit**: once there are ≥3 real business modules, at which point reviewing
multiple different modules in parallel would give real value to splitting out separate
agents.

## Phase 5 — Automated Enforcement Classification (the real state, not a proposal)

| Rule                                                            | Enforced by                                                                         | Status                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No `any`, `strict`+`noUncheckedIndexedAccess`                   | TypeScript compiler                                                                 | ✅ Tool                                                                                                                                                                                                                                                                        |
| No deep-importing `@archetype/*`                                | ESLint `no-restricted-imports`                                                      | ✅ Tool                                                                                                                                                                                                                                                                        |
| `domain/` doesn't import React/Next                             | ESLint (same rule, a separate block)                                                | ✅ Tool                                                                                                                                                                                                                                                                        |
| No hardcoded internal paths                                     | ESLint `no-hardcoded-paths.js`                                                      | ✅ Tool                                                                                                                                                                                                                                                                        |
| `consistent-type-imports`                                       | ESLint                                                                              | ✅ Tool                                                                                                                                                                                                                                                                        |
| Circular dependencies                                           | `depcruise`                                                                         | ✅ Tool                                                                                                                                                                                                                                                                        |
| Formatting                                                      | Prettier (`pre-commit` via `lint-staged`)                                           | ✅ Tool                                                                                                                                                                                                                                                                        |
| Commit message convention                                       | commitlint (`commit-msg` hook)                                                      | ✅ Tool                                                                                                                                                                                                                                                                        |
| Secrets in code                                                 | TruffleHog (CI)                                                                     | ✅ Tool                                                                                                                                                                                                                                                                        |
| Clean lint/type-check/test/build                                | `turbo run ...` (CI + `pre-push`)                                                   | ✅ Tool                                                                                                                                                                                                                                                                        |
| Rule-of-2 for a new component/hook/utility                      | —                                                                                   | ⚠️ Needs AI/code review — can't be enforced automatically (requires counting "real usage sites" semantically, not pattern matching)                                                                                                                                            |
| No duplicating a value list that already has a Zod schema       | —                                                                                   | ⚠️ Needs AI/code review — ESLint can't tell whether 2 literal arrays "mean the same business thing"                                                                                                                                                                            |
| No hardcoded literal fallback for a `NEXT_PUBLIC_*` env read    | `packages/eslint-config/no-hardcoded-env-fallback.js` (2026-11-30)                  | ✅ **Tool** — 1 SPECIFIC CASE of the row above IS now enforced via an AST pattern (`process.env.NEXT_PUBLIC_X ?? "literal"`), even though the general rule-of-2/duplicate-value case still needs review — found from 2 real bugs (CSP's `connect-src`, a feature flag default) |
| Don't push business logic up into `packages/core` unnecessarily | —                                                                                   | ⚠️ Needs code review/judgment                                                                                                                                                                                                                                                  |
| Zod-validate external data                                      | Partial: no general ESLint rule blocks `as T` (too many legitimate false positives) | ⚠️ Needs code review, covered by a checklist in the `code-review` skill                                                                                                                                                                                                        |
| Red/green test for a bug fix                                    | —                                                                                   | ⚠️ Needs the developer/AI to verify themselves — no tool can confirm "this test used to fail" after it's already passing                                                                                                                                                       |

**Not trying to turn every architectural rule into a new ESLint rule** (per the
original request) — rules that require understanding business semantics (rule-of-2,
duplicate meaning, business logic placed in the right spot) are instead written down as
an explicit checklist in the `code-review`/`redux-development` skills, rather than
forced into ESLint.

## Phase 9 — Validation (simulated, found and fixed an issue on its own)

Simulated the 8 scenarios the original request listed, assessed honestly:

| Scenario                    | Knows which file to read?                                                                                             | Issue found                                                                                                     | Adjusted                                                                                                                                                                                                                                    |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create a new feature        | ✅ `CLAUDE.md`'s navigation table → `feature-development` skill                                                       | —                                                                                                               | —                                                                                                                                                                                                                                           |
| Create a new component      | ✅ `components-and-hooks.md` + HOWTO §1                                                                               | —                                                                                                               | —                                                                                                                                                                                                                                           |
| Create a custom hook        | ✅ `components-and-hooks.md` + HOWTO §2                                                                               | —                                                                                                               | —                                                                                                                                                                                                                                           |
| Create a Redux slice        | ✅ `redux.md` + `redux-development` skill + HOWTO §4 — the most thoroughly covered scenario                           | —                                                                                                               | —                                                                                                                                                                                                                                           |
| Integrate an API            | ✅ `api-and-security.md` + HOWTO §5                                                                                   | —                                                                                                               | —                                                                                                                                                                                                                                           |
| Refactor an existing module | ✅ `feature-development` skill's Research step                                                                        | No DEDICATED skill for refactoring — a deliberate decision (see the "Not created" note above), not an oversight | Nothing to fix — the reason is already documented                                                                                                                                                                                           |
| Fix a bug                   | ⚠️ Covered by the `feature-development` skill, but merged with "feature" so the "reproduce first" part is a bit short | Found: the bug-fix guidance could be clearer if split into its own section                                      | Accepted as-is — splitting it out would duplicate 80% of the skill's content, exactly the "too many files with duplicated content" risk the original request forbids; `.claude/rules/testing.md` item 6 (red/green) already covers this gap |
| **Add a new dependency**    | ❌ Initially NO rule existed for this scenario                                                                        | **A real gap found through this exact self-validation step**                                                    | ✅ Added `.claude/rules/general.md` item 9 in this same pass                                                                                                                                                                                |

**Do any rules overlap or contradict?** None found — each rule file has a different
path-scope (`general` applies everywhere as a baseline, the other files only ADD MORE
SPECIFIC rules for a narrower scope, no rule says the opposite of another).

**Are the instructions too long?** `docs/HANDBOOK.md` is now ~700 lines — LONG if read
all at once, but this is a deliberate decision: it's read BY SECTION (via `CLAUDE.md`'s
navigation table), not all at once every time — the actual number of lines needed for a
specific task (e.g. "add a Redux slice") is only about 60-80 lines (§7 + rules/redux.md

- HOWTO §4), not 700.

**Any requirement that can't be enforced?** Already listed clearly in the Phase 5 table
above — not pretending these are tool-enforced when they aren't.

**Unnecessary boilerplate?** None — every new file maps 1:1 onto a real need confirmed
during Phase 1 research, there's no "placeholder" file.

## Related

- `docs/HANDBOOK.md`, `docs/HOWTO.md`, `CLAUDE.md`, `packages/core/CLAUDE.md` — updated
  in this same pass.
- `.claude/rules/`, `.claude/skills/`, `.claude/commands/` — newly created in this pass.
- `archetype-intranet-new/docs/fe-modular/audit-redux-architecture-2026-11-27.md` — the
  main source for the new Redux content added to HANDBOOK §7.
- `archetype-intranet-new/docs/fe-modular/audit-seo-web-standards-2026-11-27.md` — the
  source for HANDBOOK §19.

## When to revisit this decision

- When there's a **3rd real business module** — re-evaluate then whether
  `.claude/agents/` is needed, or whether rules/skills should be split further by
  domain, based on real evidence (not an estimate made ahead of time).
- When `docs/HANDBOOK.md` grows past "still convenient to read by section" (if any
  single section itself grows past ~150 lines, split that section into its own file —
  hasn't happened as of this update).
