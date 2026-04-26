import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "CityWallet",
  description: "AI-powered local offer platform"
};

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} bg-[#0A0A0F] font-sans`}>
        <SiteShell>{children}</SiteShell>
        <Toaster theme="dark" richColors position="top-center" />
      </body>
    </html>
  );
}
