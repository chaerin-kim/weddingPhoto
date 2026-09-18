import type { Metadata } from 'next';
import { Playfair_Display, Noto_Serif_KR, Noto_Sans_KR } from 'next/font/google';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
});

const notoSerifKr = Noto_Serif_KR({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-serif-kr',
});

const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  variable: '--font-sans-kr',
});

export const metadata: Metadata = {
  title: 'AI Wedding Photo Maker',
  description: '드레스, 배경, 분위기를 선택하고 나만의 웨딩 화보를 빠르게 만들어보세요.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body
        className={`${playfair.variable} ${notoSerifKr.variable} ${notoSansKr.variable} font-sans`}
      >
        {children}
      </body>
    </html>
  );
}
