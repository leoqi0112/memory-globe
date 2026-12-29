import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Memory Globe",
  description: "An atlas of where you have been and where you want to go.",
  // Ask search engines not to list the published site.
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#3ea5f8", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
