import type { Metadata } from 'next';
import { Amiri, Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-inter' 
});

const amiri = Amiri({ 
  subsets: ['arabic'], 
  weight: ['400', '700'],
  variable: '--font-amiri' 
});

export const metadata: Metadata = {
  title: 'FayḍaReads — Bibliothèque Spirituelle Trilingue',
  description: 'Lire, réciter et comprendre les œuvres de Cheikh Ibrahima Niass (RTA)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} ${amiri.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
