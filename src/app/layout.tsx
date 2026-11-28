import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

// Font pentru tot textul: Atkinson Hyperlegible Next, făcut special ca
// literele să nu se confunde (l/I/1, 0/O). Fontul pixelat rămâne doar pe
// ecranul jocului și pe titlu.
const text = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rarisim · tura de gardă",
  description: "Joc zilnic cu cazuri clinice pentru rezidențiat.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#101216",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={text.variable}>
      <body className="flex min-h-dvh flex-col bg-[#101216] antialiased">{children}</body>
    </html>
  );
}
