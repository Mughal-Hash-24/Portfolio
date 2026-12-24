import { Anybody, Doto } from "next/font/google";

export const askDisplay = Anybody({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  variable: "--font-ask-display",
  display: "swap",
});

export const askDot = Doto({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-ask-dot",
  display: "swap",
});
