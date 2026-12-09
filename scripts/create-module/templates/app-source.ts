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

/**
 * `basePathImport`: how the zone reads its basePath - the generated file for an internal
 * module, an empty string for a standalone one (no basePath).
 */
export function providersTemplate(name: string, isInternal: boolean): string {
  const basePathLine = isInternal
    ? 'import basePath from "../base-path.generated.js";'
    : 'const basePath = "";';
  return `"use client";

import { useRouter } from "next/navigation";
import { SessionBootstrap, StoreProvider, TimeZoneSync, useWorkspaceSession } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { WorkspaceChrome } from "@archetype/shared";
${basePathLine}

/**
 * Client context for the whole app. Its own "use client" module: layout.tsx (a Server
 * Component) can't pass functions - such as reducers - to a Client Component. When the
 * module gets its first Redux slice, pass it as <StoreProvider extraReducers={...}>.
 */
export function Providers({
  locale,
  timeZone,
  children,
}: {
  locale: Locale;
  /** Already resolved server-side (\`getRequestTimeZone()\`). */
  timeZone: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      <StoreProvider>
        <SessionBootstrap />
        <TimeZoneSync />
        <ModuleWorkspace>{children}</ModuleWorkspace>
      </StoreProvider>
    </LocaleProvider>
  );
}

/** This zone's side of the shared workspace chrome (one page today: "${name}"). */
function ModuleWorkspace({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useWorkspaceSession();

  return (
    <WorkspaceChrome
      zone="${name}"
      basePath={basePath}
      currentPageId="${name}"
      router={router}
      {...session}
    >
      {children}
    </WorkspaceChrome>
  );
}
`;
}

/** The zone's Next.js Proxy: sign-in check + nonce-based CSP (createAppProxy()). */
export function proxyTemplate(): string {
  return `import { createAppProxy } from "@archetype/core/proxy";

// Paths are inside the basePath. Everything else needs a session.
export const proxy = createAppProxy({ publicPaths: ["/api/health", "/robots.txt"] });

// Must be a static literal (Next.js reads it at build time). Next.js prefixes the basePath;
// "/" is listed on its own because the basePath root has no segment after the prefix.
export const config = {
  matcher: ["/", "/((?!_next/static|_next/image|favicon.ico).*)"],
};
`;
}

/**
 * Self-hosted brand fonts (next/font). Per app, not in packages/shared: that package
 * stays Next.js-free, and each zone serves its own font files anyway.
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
import { DEFAULT_LOCALE, isLocale } from "@archetype/i18n";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "${pascalName} | Archetype Group",
  description: "Module ${name}",
  // Behind sign-in: never indexed (robots.txt disallows everything too).
  robots: { index: false, follow: false },
};

// Reads the locale and time-zone cookies server-side, so <html lang> and the first render
// are already right (see packages/core/CLAUDE.md section 4c).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;

  return (
    <html lang={locale} className={\`h-full antialiased \${fontVariables}\`}>
      <body className="min-h-full flex flex-col">
        <Providers locale={locale} timeZone={timeZone}>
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

// Branded 404 in the request's locale. No \`reset\`: a missing route has nothing to retry.
export default async function NotFound() {
  const t = pickMessages(await getRequestLocale(), { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
`;
}

export function messagesEnTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";

// The workspace chrome's wording lives in @archetype/shared.
export const en = createMessages({
  notFoundTitle: "Page not found",
});
`;
}

export function messagesViTemplate(): string {
  return `import { createMessages } from "@archetype/i18n";
import type { en } from "./en";

export const vi: typeof en = createMessages({
  notFoundTitle: "Không tìm thấy trang này",
});
`;
}

export function robotsTxtTemplate(): string {
  return `User-agent: *
Disallow: /
`;
}

export function healthRouteTemplate(): string {
  return `// Liveness only: never calls a database or API, so a backend outage doesn't restart this
// container. \`version\` comes from RELEASE_SHA, set at runtime by the image pipeline.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
`;
}
