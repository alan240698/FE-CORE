import { Cal_Sans, Questrial } from "next/font/google";

// Same as apps/shell/app/fonts.ts. Not shared: packages/shared stays Next.js-free
// (Storybook), and next/font self-hosts per build anyway.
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
