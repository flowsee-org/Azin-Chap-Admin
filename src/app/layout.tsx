import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'پنل مدیریت | آذین چاپ البرز',
  description: 'سامانه مدیریت محتوای وب‌سایت آذین چاپ البرز',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="min-h-screen bg-[#0a0a0a] text-slate-200 antialiased">{children}</body>
    </html>
  );
}
