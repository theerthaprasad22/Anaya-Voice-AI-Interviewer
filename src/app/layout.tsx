import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Anaya AI Screener',
  description: 'AI-powered voice screening by Anaya',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
