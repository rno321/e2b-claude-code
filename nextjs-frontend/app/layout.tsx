import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Claude Code Assistant | VibeKit Chat",
  description: "A beautiful chat interface for Claude Code running in Daytona sandbox via VibeKit",
  keywords: ["AI", "Claude", "Code Assistant", "Chat", "VibeKit", "Daytona"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${geistSans.variable} ${geistMono.variable} h-full font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
