import type { Metadata, Viewport } from 'next';
import {
  Anton,
  Archivo_Black,
  Barlow_Condensed,
  Instrument_Serif,
  Playfair_Display,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/context/AppContext';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
  display: 'swap',
});

const archivoBlack = Archivo_Black({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-archivo-black',
  display: 'swap',
});

const barlowCondensed = Barlow_Condensed({
  weight: ['700', '800', '900'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-barlow-condensed',
  display: 'swap',
});

const playfairDisplay = Playfair_Display({
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-instrument-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CUTTRACK',
  description:
    'Discipline, consistency, and precision tracking for Indian nutrition, training, running, and body progress.',
  icons: {
    icon: '/icon.svg?v=3',
    shortcut: '/icon.svg?v=3',
  },
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`h-full antialiased ${anton.variable} ${archivoBlack.variable} ${barlowCondensed.variable} ${playfairDisplay.variable} ${instrumentSerif.variable} ${spaceGrotesk.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#FFFFFF] text-[#111111] selection:bg-[#111111] selection:text-[#FFFFFF]"
      >
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
