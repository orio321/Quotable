import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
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
  title: {
    default: "Quotable: AEO & GEO scripts for creators",
    template: "%s · Quotable",
  },
  description:
    "Paste one video idea. Quotable writes the script, titles, description and tags so Google, AI Overviews, ChatGPT and Perplexity pick your video up. Then audit your channel and fix every mistake in one click.",
  applicationName: "Quotable",
  keywords: ["AEO", "GEO", "answer engine optimization", "generative engine optimization", "YouTube SEO", "script writer", "creator tools"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
