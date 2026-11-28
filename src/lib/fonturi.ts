import { Atkinson_Hyperlegible_Next } from "next/font/google";

// Atkinson Hyperlegible Next: făcut ca literele să nu se confunde (l/I/1,
// 0/O), cu diacritice românești. Îl folosesc și textul paginii, și textul
// desenat pe ecranul jocului.
export const fontText = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-text",
  display: "swap",
});
