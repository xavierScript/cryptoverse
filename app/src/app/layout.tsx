import type { Metadata } from 'next';
import { AppProviders } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cryptoverse — Learn Crypto & Solana by Playing With Live Markets',
  description:
    'A story-driven, CryptoZombies-inspired crypto learning adventure starring Cyber-Gecko, powered by live CoinGecko API data, Privy Solana Devnet wallets, and MagicBlock Ephemeral Rollups.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="cv-starfield font-sans text-slate-100 antialiased selection:bg-emerald-400/30 selection:text-emerald-200">
        <AppProviders>
          <Navbar />
          <main className="min-h-[calc(100vh-64px)]">{children}</main>
        </AppProviders>
      </body>
    </html>
  );
}
