import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Montserrat, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import StorefrontShell from "@/components/storefront-shell";

const montserrat = Montserrat({
  variable: "--font-sans",
  subsets: ["vietnamese", "latin"],
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["vietnamese", "latin"],
  display: "swap",
  weight: ["700", "800", "900"],
});

export const metadata: Metadata = {
  title: "ICONDENIM® | Thời Trang Nam Cao Cấp - Double Deal 11.11",
  description:
    "ICONDENIM - Thương hiệu thời trang nam hiện đại. Quần Jeans TechUrban, Đồ Thu Đông, Áo Thun, Quần Tây, Sportcation Collection.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${montserrat.variable} ${barlowCondensed.variable} h-full antialiased scroll-smooth`}
    >
      <body
        className="min-h-full flex flex-col bg-white text-zinc-900 font-sans"
      >
        <Suspense fallback={<main className="flex-1">{children}</main>}>
          <StorefrontShell>{children}</StorefrontShell>
        </Suspense>
      </body>
    </html>
  );
}
