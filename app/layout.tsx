import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Amigo Invisible 2026",
  description: "Descubre a quién te toca regalar.",
  robots: { index: false, follow: false }
};
export const viewport: Viewport = { themeColor: "#070B14" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${body.variable} ${display.variable}`}>
      <body className="bg-space font-sans text-slate-100 antialiased">{children}</body>
    </html>
  );
}
