import { Cal_Sans, Questrial } from "next/font/google";

// `next/font/google` is part of `next` itself - no new package needed, self-hosts the
// font files at build time (no runtime request to Google's CDN, no layout-shift-prone
// external `<link>`). `vietnamese` subset included - real UI copy in this app ships in
// Vietnamese (see `messages/vi.ts`).
//
// Body text is Questrial; bold/semibold text (`font-display`, see theme.css's
// `--font-display`) is Cal Sans - ported from the real Archetype Group Design System
// mockup (2026-12-01), which already pairs these two for the exact same brand. Each
// `variable` name matches what theme.css's `--font-sans`/`--font-display` already
// reference (`var(--font-questrial)`/`var(--font-cal-sans)`), so this correctly
// supplies the real font wherever `fontVariables` is applied, without needing to touch
// theme.css - Storybook/non-Next.js contexts still fall back to the plain CSS
// font-stack there, this is additive, not a replacement. Both fonts ship only 1 real
// weight (400) - `font-synthesis-weight: none` (theme.css) stops the browser faking a
// bold on top of Cal Sans, which is already heavy.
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

export const fontVariables = `${questrial.variable} ${calSans.variable}`;
