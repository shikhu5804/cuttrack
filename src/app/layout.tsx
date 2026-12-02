import type { Metadata, Viewport } from 'next';
import { Anton, Archivo_Black, Playfair_Display } from 'next/font/google';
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

const playfairDisplay = Playfair_Display({
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CUTTRACK',
  description:
    'Discipline, consistency, and precision tracking for Indian nutrition, training, running, and body progress.',
  icons: {
    icon: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#111111',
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
      className={`h-full dark antialiased ${anton.variable} ${archivoBlack.variable} ${playfairDisplay.variable}`}
    >
      <body className="min-h-full bg-[#111111] text-[#F5F5F5] selection:bg-[#93FC04] selection:text-[#111111]">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
