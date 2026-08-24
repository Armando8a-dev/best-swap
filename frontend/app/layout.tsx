import type { Metadata } from "next";
import { Sora, Space_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-display",
});
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-num",
});

export const metadata: Metadata = {
  title: "BestSwap — Conversion Chamber",
  description: "Swap tokens through Uniswap V2 liquidity with a protocol fee and slippage floor computed on-chain before the trade executes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${spaceMono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
