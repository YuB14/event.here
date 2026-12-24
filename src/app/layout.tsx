import type { Metadata } from "next";
import { Anybody, Geist } from "next/font/google";
import { DemoBar } from "@/components/site/demo-bar";
import { SkipLink } from "@/components/site/skip-link";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: {
    default: "Event Platform: temukan acara di kotamu",
    template: "%s | Event Platform",
  },
  description:
    "Proyek portofolio platform event: temukan acara, ambil tiket, dan tunjukkan QR di pintu masuk. Semua event fiktif.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${anybody.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <SkipLink />
        <DemoBar />
        {children}
      </body>
    </html>
  );
}
