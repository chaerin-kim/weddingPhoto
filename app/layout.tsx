import type { Metadata } from 'next';
import './globals.css';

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
      <body>{children}</body>
    </html>
  );
}
