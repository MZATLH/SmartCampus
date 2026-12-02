import { Instrument_Sans } from 'next/font/google';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-instrument-sans',
});

export const metadata = {
  title: {
    default: 'Smart Campus Reporting',
    template: '%s · Smart Campus Reporting',
  },
  description: 'Laporan fasilitas kampus yang cepat, transparan, dan terukur.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="h-full">
      <body className={`${instrumentSans.variable} min-h-full font-sans`}>{children}</body>
    </html>
  );
}
