// Templates for this scaffold's APP SOURCE files: everything under app/, plus
// public/robots.txt. See ../../create-module.ts's own doc comment for the scaffold's
// overall design, and ./config.ts / ./docs.ts for the other 2 template categories.

export function globalsCssTemplate(): string {
  return `@import "tailwindcss";
@import "@archetype/tailwind-config/theme.css";
@source "../../../packages/shared/**/*.{ts,tsx}";

body {
  background: var(--color-surface-main);
  color: var(--color-neutral-900);
  font-family: var(--font-sans);
  font-size: var(--text-base);
}
`;
}

export function providersTemplate(): string {
  return `"use client";

import { SessionBootstrap, StoreProvider, TimeZoneSync } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { LanguageSwitcher } from "@archetype/shared";

// No extraReducers yet - this module has no state of its own. When it gets its first
// real Redux slice, import the reducer HERE (never in layout.tsx - see root
// CLAUDE.md rule 4) and pass it as extraReducers={{ <key>: <reducer> }}.
//
// \`locale\`, \`timeZone\` and \`languageLabel\` (plain strings, serializable) are safe
// to pass down from layout.tsx - see apps/it-ticket/app/providers.tsx's own doc comment
// for why a reducer FUNCTION cannot make that same Server->Client crossing.
//
// <SessionBootstrap/> restores the sign-in session on every load of this zone (each
// cross-zone navigation is a full page load); <TimeZoneSync/> moves dates to the
// user's own time zone - both mounted once, inside <StoreProvider>, exactly like
// apps/shell/app/providers.tsx and apps/it-ticket/app/providers.tsx.
export function Providers({
  locale,
  timeZone,
  languageLabel,
  children,
}: {
  locale: Locale;
  /** Already resolved server-side (\`getRequestTimeZone()\`). */
  timeZone: string;
  languageLabel: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      <div className="flex justify-end p-2">
        <LanguageSwitcher ariaLabel={languageLabel} />
      </div>
      <StoreProvider>
        <SessionBootstrap />
        <TimeZoneSync />
        {children}
      </StoreProvider>
    </LocaleProvider>
  );
}
`;
}

/**
 * `next/font/google` (part of `next` itself, no new dependency) - self-hosts the real
 * Questrial/Cal Sans brand fonts (the Archetype Group Design System's pairing, ported
 * 2026-12-01 from /home/luong/new-intranet-mockup) at build time. Without this,
 * `theme.css`'s `--font-sans`/`--font-display` only ever declare the font NAME as a
 * plain CSS font-stack - every page silently falls back to the system sans the whole
 * time. Not centralized into packages/shared - that package is deliberately kept
 * Next.js-free for its Storybook build, and the generated font files aren't actually
 * shared across Multi-Zones apps regardless of where the TS call site lives, so there
 * is no real DRY benefit to extracting it, only a Next.js-dependency leak to avoid.
 */
export function fontsTemplate(): string {
  return `import { Cal_Sans, Questrial } from "next/font/google";

const questrial = Questrial({
  weight: "400",
  subsets: ["latin", "vietnamese"],
  variable: "--font-questrial",
  display: "swap",
});
const calSans = Cal_Sans({
  weight: "400",
  subsets: ["latin", "vietnamese"],
  variable: "--font-cal-sans",
  display: "swap",
});

export const fontVariables = \`\${questrial.variable} \${calSans.variable}\`;
`;
}

export function layoutTemplate(name: string, pascalName: string): string {
  return `import type { Metadata } from "next";
import { getRequestLocale, getRequestTimeZone } from "@archetype/core/server";
import { DEFAULT_LOCALE, isLocale, pickMessages } from "@archetype/i18n";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import { en } from "./messages/en";
import { vi } from "./messages/vi";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pascalName} | Archetype Group",
  description: "Module ${name}",
  // Internal, behind-auth dashboard - never meant to be search-indexed. Defense-in-depth
  // (public/robots.txt already disallows everything) - see
  // audit-seo-web-standards-2026-11-27.md.
  robots: { index: false, follow: false },
};

// Async Server Component - reads the locale and time-zone cookies so <html lang> and
// this module's own Server Components start in the right locale and zone on the first
// response (English default, no cookie yet = English; no zone yet = the org default -
// see apps/it-ticket/app/layout.tsx and packages/core/CLAUDE.md section 4c).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = pickMessages(locale, { en, vi });

  return (
    <html lang={locale} className={\`h-full antialiased \${fontVariables}\`}>
      <body className="min-h-full flex flex-col">
        <Providers locale={locale} timeZone={timeZone} languageLabel={t.languageLabel}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
`;
}

export function pageTemplate(pascalName: string): string {
  return `import { PageHeader } from "@archetype/shared";

export default function Page() {
  return (
    <main className="flex flex-1 flex-col gap-6 p-16">
      <PageHeader title="${pascalName}" />
      <p>Build the real UI for this module here.</p>
    </main>
  );
}
`;
}

export function notFoundTemplate(): string {
  return `import { getRequestLocale } from "@archetype/core/server";
import { ErrorFallback } from "@archetype/shared";
import { pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's not-found convention (app/not-found.tsx) - without this file, a
// bad URL falls through to Next.js's own unbranded default 404 page instead of this
// app's shared error UI. No reset prop passed - a missing route has nothing to retry.
export default async function NotFound() {
  const t = pickMessages(await getRequestLocale(), { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
`;
}

export function messagesEnTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";

export const en = createMessages({
  notFoundTitle: "Page not found",
  languageLabel: "Language",
});
`;
}

export function messagesViTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";

export const vi = createMessages({
  notFoundTitle: "Không tìm thấy trang",
  languageLabel: "Ngôn ngữ",
});
`;
}

export function robotsTxtTemplate(): string {
  return `User-agent: *
Disallow: /
`;
}

export function healthRouteTemplate(): string {
  return `// Health check for Docker Swarm - ONLY reports liveness, does NOT call any
// database/API (see trien-khai-docker-swarm-cho-fe.md section 3 - liveness should not
// depend on other systems).
//
// \`version\` is read from a RUNTIME env var, set by whichever pipeline builds the real
// Docker image (outside this repo - see Shared/009, repo archetype-intranet-new) -
// defaults to "unknown" until that pipeline sets RELEASE_SHA.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
`;
}
