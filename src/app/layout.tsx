import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers/Providers";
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
  title: "BOUA Group ERP",
  description: "Business of Unified Africa Group — Plateforme ERP intégrée",
  icons: {
    icon: "/logo-boua.svg",
    shortcut: "/logo-boua.svg",
    apple: "/logo-boua.svg",
  },
  appleWebApp: { capable: true, title: "BOUA ERP", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#1C0E02",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
