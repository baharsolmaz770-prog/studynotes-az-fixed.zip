import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'studynotes.az — Onlayn sınaq platforması',
  description: 'Azərbaycan məktəblilərinə buraxılış və fənn sınaqları. Birdəfəlik ödəniş, ömürlük giriş, ətraflı statistika.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={inter.variable}>
      <body className="font-sans min-h-screen">{children}</body>
    </html>
  );
}
