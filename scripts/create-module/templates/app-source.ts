// Templates for this scaffold's APP SOURCE files: everything under app/, plus
// public/robots.txt. See ../../create-module.ts's own doc comment for the scaffold's
// overall design, and ./config.ts / ./docs.ts for the other 2 template categories.

export function globalsCssTemplate(): string {
  return `@import "tailwindcss";
@import "@archetype/tailwind-config/theme.css";
@source "../../../packages/shared/**/*.{ts,tsx}";

body {
  background: var(--color-ag-paper);
  color: var(--color-ag-grey-700);
  font-family: var(--font-sans);
}
`;
}

export function providersTemplate(): string {
  return `"use client";

import { StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { LanguageSwitcher } from "@archetype/shared";

// No extraReducers yet - this module has no state of its own. When it gets its first
// real Redux slice, import the reducer HERE (never in layout.tsx - see root
// CLAUDE.md rule 4) and pass it as extraReducers={{ <key>: <reducer> }}.
//
// \`locale\` (a plain string, serializable) is safe to pass down from layout.tsx -
// see apps/it-ticket/app/providers.tsx's own doc comment for why a reducer FUNCTION
// cannot make that same Server->Client crossing.
export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <div className="flex justify-end p-2">
        <LanguageSwitcher />
      </div>
      <StoreProvider>{children}</StoreProvider>
    </LocaleProvider>
  );
}
`;
}

/**
 * `next/font/google` (part of `next` itself, no new dependency) - self-hosts the real
 * Roboto/Archivo brand fonts at build time. Without this, `theme.css`'s
 * `--font-sans`/`--font-heading` only ever declare the font NAME as a plain CSS
 * font-stack - every page silently falls back to Arial/system sans the whole time,
 * confirmed empirically (`document.fonts.size === 0` in a real browser) before this
 * fix existed - see audit-dependency-build-2026-11-27.md. Not centralized into
 * packages/shared - that package is deliberately kept Next.js-free for its Storybook
 * build, and the generated font files aren't actually shared across Multi-Zones apps
 * regardless of where the TS call site lives, so there is no real DRY benefit to
 * extracting it, only a Next.js-dependency leak to avoid.
 */
export function fontsTemplate(): string {
  return `import { Roboto, Archivo } from "next/font/google";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
});
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-heading",
  display: "swap",
});

export const fontVariables = \`\${roboto.variable} \${archivo.variable}\`;
`;
}

export function layoutTemplate(name: string, pascalName: string): string {
  return `import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE_NAME } from "@archetype/i18n";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pascalName} | Archetype Group",
  description: "Module ${name}",
  // Internal, behind-auth dashboard - never meant to be search-indexed. Defense-in-depth
  // (public/robots.txt already disallows everything) - see
  // audit-seo-web-standards-2026-11-27.md.
  robots: { index: false, follow: false },
};

// Async Server Component - reads the locale cookie so <html lang> and this module's
// own Server Components start in the right locale on the first response (English
// default, no cookie yet = English - see apps/it-ticket/app/layout.tsx and
// @archetype/i18n's own doc comment for the full multi-locale mechanism).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const rawLocale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;

  return (
    <html lang={locale} className={\`h-full antialiased \${fontVariables}\`}>
      <body className="min-h-full flex flex-col">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
`;
}

export function pageTemplate(pascalName: string): string {
  return `export default function Page() {
  return (
    <main className="flex flex-1 flex-col gap-6 p-16">
      <h1 className="font-heading text-ag-teal-700 text-3xl font-semibold">${pascalName}</h1>
      <p>Build the real UI for this module here.</p>
    </main>
  );
}
`;
}

export function notFoundTemplate(): string {
  return `import { cookies } from "next/headers";
import { ErrorFallback } from "@archetype/shared";
import { LOCALE_COOKIE_NAME, pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's not-found convention (app/not-found.tsx) - without this file, a
// bad URL falls through to Next.js's own unbranded default 404 page instead of this
// app's shared error UI. No reset prop passed - a missing route has nothing to retry.
export default async function NotFound() {
  const locale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  const t = pickMessages(locale, { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
`;
}

export function messagesEnTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";

export const en = createMessages({
  notFoundTitle: "Page not found",
});
`;
}

export function messagesViTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";

export const vi = createMessages({
  notFoundTitle: "Khong tim thay trang",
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
