import type { Metadata } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DSG – Deutsche Squad Gemeinschaft",
  description:
    "Deutschlands beste deutschsprachige Squad-Community. Seit 2017 verbinden wir über 125+ Mitglieder.",
  openGraph: {
    title: "DSG – Deutsche Squad Gemeinschaft",
    description: "Deutschlands beste deutschsprachige Squad-Community.",
    siteName: "DSG Gaming",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={`${barlowCondensed.variable} ${inter.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#0D0F0E] text-[#F0EDE8]">
        {children}
      </body>
    </html>
  );
}
