import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "BestSwap — Uniswap V2 Swap Wrapper",
  description: "Swap ERC20 tokens via Uniswap V2 with protocol fee and BPS slippage protection.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
