import { Cal_Sans, Questrial } from "next/font/google";

// next/font self-hosts fonts at build time (no runtime Google request). `vietnamese`
// subset is needed for vi copy. Questrial = body, Cal Sans = `font-display`; the
// `variable` names match theme.css's --font-sans/--font-display. Both ship only weight
// 400; theme.css sets `font-synthesis-weight: none` so Cal Sans is never faux-bolded.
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
