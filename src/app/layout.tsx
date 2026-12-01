import type { Metadata } from "next";
import { Space_Grotesk, Geist_Mono } from "next/font/google";
import { Nav } from "@/components/nav";
import { ThemeScript } from "@/components/theme-script";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Attaché",
  description:
    "Attaché connects students, institutions, and companies around industrial attachments and internships.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* suppressHydrationWarning: browser extensions (Grammarly, password
          managers, etc.) commonly inject attributes like
          data-gr-ext-installed onto <body> before React hydrates. That's a
          real DOM difference but not a bug in this app — see
          https://nextjs.org/docs/messages/react-hydration-error */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <ThemeScript />
        <Nav />
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
