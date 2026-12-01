import { Cal_Sans, Questrial } from "next/font/google";

// Same fonts, same reasoning as apps/shell/app/fonts.ts (not shared into a common
// package - packages/shared is deliberately kept Next.js-free so its Storybook build
// can run outside Next.js's compiler, and next/font's font files are self-hosted
// per-build anyway, never actually shared across Multi-Zones apps regardless of where
// the TS call site lives - see that file's doc comment for the full rationale).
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
