import type { Metadata } from "next";
import {
  Noto_Sans,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
} from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-malayalam",
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kannada",
});

export const metadata: Metadata = {
  title: "HealSpeak — Clinical Communication Integrity System",
  description:
    "Beyond Translation. Towards Verified Understanding. Verify clinical meaning and measure patient understanding across languages.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${notoSans.variable} ${notoMalayalam.variable} ${notoKannada.variable}`}
    >
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col antialiased"
      >
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
