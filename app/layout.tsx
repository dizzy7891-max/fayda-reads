import type { Metadata, Viewport } from 'next';
import { Amiri, Inter, Lora } from 'next/font/google';
import './globals.css';
import {siteUrl} from '../lib/site-url';
import {LanguageProvider} from '../components/InterfaceLanguage';
import AudioProvider from '../components/AudioProvider';
import MobileProvider from '../components/MobileProvider';

const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-inter' 
});

const amiri = Amiri({ 
  subsets: ['arabic'], 
  weight: ['400', '700'],
  variable: '--font-amiri' 
});

const lora = Lora({subsets: ['latin'],variable: '--font-lora',display:'swap'});

export const metadata: Metadata = {
  metadataBase:new URL(siteUrl()),
  title: {default:'FaydaReads — Lire, écrire et transmettre',template:'%s | FaydaReads'},
  applicationName:'FaydaReads',
  openGraph:{type:'website',siteName:'FaydaReads',title:'FaydaReads — Lire, écrire et transmettre',description:'Bibliothèque spirituelle et littéraire de la Fayḍa.',locale:'fr_FR',alternateLocale:['en','ar']},
  twitter:{card:'summary',title:'FaydaReads',description:'Lire, écrire et transmettre.'},
  description: 'Le patrimoine de Cheikh Ibrahima Niass et les écrits de ses condisciples.',
  appleWebApp:{capable:true,title:'FaydaReads',statusBarStyle:'default'},
  icons:{apple:'/icons/apple-touch-icon.png'},
};

export const viewport:Viewport={themeColor:"#F7F5EE",viewportFit:"contain"};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${inter.variable} ${amiri.variable} ${lora.variable}`}>
      <body className="font-sans antialiased"><div id="fayda-safe-top" aria-hidden="true"/><MobileProvider><AudioProvider><LanguageProvider>{children}</LanguageProvider></AudioProvider></MobileProvider></body>
    </html>
  );
}
