import type { Metadata } from 'next';
import { Big_Shoulders, IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import './globals.css';

const display = Big_Shoulders({ variable: '--font-big-shoulders', subsets: ['latin'], adjustFontFallback: false });
const sans = IBM_Plex_Sans({ variable: '--font-plex-sans', subsets: ['latin'], weight: ['400', '600', '700'] });
const mono = IBM_Plex_Mono({ variable: '--font-plex-mono', subsets: ['latin'], weight: ['400', '600'] });

export const metadata: Metadata = {
  title: 'Ordem VTT: dados e ficha para Ordem Paranormal',
  description: 'Role dados, faça testes de atributo e acompanhe sua ficha de Ordem Paranormal.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
