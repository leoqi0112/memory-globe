import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Memory Globe",
  description: "An atlas of where you have been and where you want to go.",
  // The published site is one person's atlas, so ask search engines not to list it.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0c0c0d", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
