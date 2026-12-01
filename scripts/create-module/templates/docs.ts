// Templates for this scaffold's DOCUMENTATION files: the app's own README.md, plus
// modules/<name>/'s root and per-subdirectory READMEs. See ../../create-module.ts's own
// doc comment for the scaffold's overall design, and ./config.ts / ./app-source.ts for
// the other 2 template categories.

export function readmeTemplate(name: string, pascalName: string, zone: string): string {
  return `# ${name}

Scaffolded by \`scripts/create-module.ts\` - replace this file's content once the module
has a real purpose.

Routed as \`zone: "${zone}"\` in \`modules.config.ts\`.

## Commands

\`\`\`bash
pnpm --filter @archetype/${name} run dev
pnpm --filter @archetype/${name} run build
pnpm --filter @archetype/${name} run test
pnpm --filter @archetype/${name} run e2e        # add a spec under e2e/ first - an empty
                                                  # e2e/ directory is skipped by CI
pnpm --filter @archetype/${name} run type-check
pnpm --filter @archetype/${name} run lint
\`\`\`

## What's covered by tests, and what isn't yet

Nothing yet - \`modules/${name}/\` is empty. Add the module's real logic under
\`modules/${name}/{domain,store,components,types,mocks,messages}/\`, following
\`apps/it-ticket/modules/it-ticket/\` as the reference structure (see its README and
\`packages/core/CLAUDE.md\` for the Open/Closed contract this relies on). ${pascalName}'s
own README should list what's tested and what deliberately isn't, the same way
it-ticket's README does.
`;
}

/**
 * Documents a real structural gap this scaffold otherwise leaves silent: the 6
 * subdirectory READMEs below never mention featureFlags.ts, but apps/it-ticket's real
 * one (the reference implementation every module is told to copy) has it sitting at
 * modules/it-ticket/featureFlags.ts - the MODULE ROOT, not inside domain/store/
 * components/types/mocks/messages. Without this file, a team scaffolding their first
 * flagged feature has nothing telling them where it goes and could easily nest it
 * inside one of the 6 subdirs instead (see
 * engineering-standards-audit-2026-11-26.md, finding ES-? "scaffold vs reality drift").
 */
export function moduleRootReadme(name: string): string {
  return `# modules/${name}/

This module's own logic - mirrors \`apps/it-ticket/modules/it-ticket/\` (the reference
implementation every later module copies the structure of). See each subdirectory's own
README.md for what belongs there.

\`featureFlags.ts\`, if/when this module needs a feature flag, goes directly HERE, at the
module root - NOT inside any of the subdirectories below. See
\`apps/it-ticket/modules/it-ticket/featureFlags.ts\` for the reference implementation, and
root \`feature-flags.config.ts\` for why: add it together with its first real flag
consumer, not ahead of time - an unused flag is the same dead-code pattern already
removed once from this repo (see \`ticketSlice.statusFilter\`'s history).
`;
}

export function moduleDirReadme(dir: string): string {
  const notes: Record<string, string> = {
    domain:
      "Pure business logic only - no React, no Next.js imports (enforced by ESLint boundaries.js). Testable with plain Vitest, no rendering needed.",
    store:
      "Redux slice(s) and RTK Query endpoints for this module (injectEndpoints into @archetype/core's baseApi - never createApi() directly). Wire a new slice's reducer into app/providers.tsx, never into packages/core. When you add your FIRST slice here, also add a hooks.ts exporting useAppSelector/useAppDispatch typed against this app's real RootState (@archetype/core's InferRootState<TExtra> + react-redux's useSelector.withTypes<T>()/useDispatch.withTypes<T>()) - see apps/it-ticket/modules/it-ticket/store/hooks.ts for the reference implementation. Not scaffolded here (no file needed) because there is no reducer yet to type it against - this note is the template.",
    components: "React components for this module's UI.",
    types: "Shared TypeScript types for this module's domain data.",
    mocks: "MSW request handlers for this module's component tests.",
    messages:
      "This module's UI text, wrapped with @archetype/i18n's createMessages() (see apps/it-ticket/modules/it-ticket/messages/vi.ts for the reference pattern) - add a vi.ts file here together with the component that first uses it, not ahead of time.",
  };
  return `# ${dir}/

${notes[dir] ?? ""}
`;
}
