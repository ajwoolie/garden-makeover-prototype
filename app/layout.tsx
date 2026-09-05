import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Backyard Makeover Studio",
  description: "Upload a backyard photo, pick a style, get an AI render and an indicative build quote.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-ink-950 font-sans antialiased">{children}</body>
    </html>
  );
}
