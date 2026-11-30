import type { Metadata, Viewport } from "next";
import { fontText } from "@/lib/fonturi";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rarisim · cel mai rar răspuns",
  description: "Joc zilnic pentru rezidențiat: dă răspunsul corect pe care nu l-ar da nimeni altcineva.",
  robots: { index: false, follow: false },
  // adăugat pe ecranul de start, se deschide ca o aplicație, pe tot ecranul
  appleWebApp: { capable: true, title: "Rarisim", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#101216",
  width: "device-width",
  initialScale: 1,
  // scena intră și sub notch și sub bara de jos; marginile se păstrează cu
  // env(safe-area-inset-*)
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={fontText.variable}>
      <body className="flex min-h-dvh flex-col bg-[#101216] antialiased">{children}</body>
    </html>
  );
}
