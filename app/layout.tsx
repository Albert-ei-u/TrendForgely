import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

// Fonts load in the browser (not at build time), so a slow network never blocks the dev server.
const FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap";

export const metadata: Metadata = {
  title: "TrendForgely — Turn trends into content",
  description: "Real-time trends turned into scripts, captions, thumbnails and short videos with AI.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="min-h-screen">
        {children}
        <Toaster theme="light" position="bottom-right" toastOptions={{ className: "!bg-elevated !border-line !text-fg" }} />
      </body>
    </html>
  );
}
