import { Figtree, Gabarito } from "next/font/google";

const text = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const display = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });

export const ownerFonts = `${text.variable} ${display.variable}`;
