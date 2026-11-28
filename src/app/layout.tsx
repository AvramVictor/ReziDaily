import type { Metadata, Viewport } from "next";
import { fontText } from "@/lib/fonturi";
import "./globals.css";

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
    <html lang="ro" className={fontText.variable}>
      <body className="flex min-h-dvh flex-col bg-[#101216] antialiased">{children}</body>
    </html>
  );
}
