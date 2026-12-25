import { I18nProvider } from "@/lib/i18n/client";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: "./fonts/Newsreader.woff2",
  variable: "--font-display",
  weight: "400 600",
  adjustFontFallback: "Times New Roman",
});

const body = localFont({
  src: "./fonts/DM-Sans.woff2",
  variable: "--font-body",
  weight: "400 600",
});

export const metadata: Metadata = {
  title: "Tend",
  description: "A companion for the recurring care that keeps you well.",
};

export const viewport: Viewport = {
  themeColor: "#f4ede1",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
