'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  ShieldCheck,
  Users,
  Boxes,
  BookOpen,
  Inbox,
  LayoutTemplate,
  Activity,
  Building2,
  Award,
  Quote,
  Image,
  FileText,
  ChevronLeft,
  Menu,
  X,
} from 'lucide-react';

import { BASE_PATH } from '@/lib/assets';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'نمای کلی', icon: LayoutDashboard, href: `${BASE_PATH}/admin` },
  { id: 'inquiries', label: 'درخواست‌های استعلام', icon: Inbox, href: `${BASE_PATH}/admin/inquiries` },
  { id: 'site-content', label: 'محتوای سایت', icon: LayoutTemplate, href: `${BASE_PATH}/admin/site-content` },
  { id: 'products', label: 'محصولات', icon: Boxes, href: `${BASE_PATH}/admin/products` },
  { id: 'articles', label: 'مقالات', icon: BookOpen, href: `${BASE_PATH}/admin/articles` },
  { id: 'clients', label: 'مشتریان و شرکا', icon: Users, href: `${BASE_PATH}/admin/clients` },
  { id: 'services', label: 'خدمات', icon: Activity, href: `${BASE_PATH}/admin/services` },
  { id: 'machines', label: 'دستگاه‌ها', icon: FileText, href: `${BASE_PATH}/admin/machines` },
  { id: 'portfolio', label: 'نمونه‌کارها', icon: Building2, href: `${BASE_PATH}/admin/portfolio` },
  { id: 'certifications', label: 'گواهینامه‌ها', icon: Award, href: `${BASE_PATH}/admin/certifications` },
  { id: 'testimonials', label: 'تکیات مشتریان', icon: Quote, href: `${BASE_PATH}/admin/testimonials` },
  { id: 'company', label: 'اطلاعات شرکت', icon: ShieldCheck, href: `${BASE_PATH}/admin/company` },
  { id: 'media', label: 'رسانه‌ها', icon: Image, href: `${BASE_PATH}/admin/media` },
  { id: 'users', label: 'کاربران', icon: Users, href: `${BASE_PATH}/admin/users` },
];

const LOGIN_PATH = `${BASE_PATH}/admin/login`;
const DASHBOARD_PATH = `${BASE_PATH}/admin`;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://azin-chap-newui.vercel.app';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [checkingSession, setCheckingSession] = useState(true);
  const isLoginPage = pathname === LOGIN_PATH;

  useEffect(() => {
    if (isLoginPage) {
      setCheckingSession(false);
      return;
    }
    let active = true;
    setCheckingSession(true);
    fetch(`${BASE_PATH}/api/admin/session`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.authenticated) {
          router.replace(LOGIN_PATH);
          return;
        }
        setCheckingSession(false);
      })
      .catch(() => {
        if (active) router.replace(LOGIN_PATH);
      });
    return () => {
      active = false;
    };
  }, [isLoginPage, router, pathname]);

  const isActive = (href: string) =>
    href === DASHBOARD_PATH ? pathname === DASHBOARD_PATH : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    await fetch(`${BASE_PATH}/api/admin/logout`, { method: 'POST' });
    router.replace(LOGIN_PATH);
  };

  if (isLoginPage) return <>{children}</>;

  if (checkingSession) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0a0a0a]">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-800 bg-[#0a0a0a] transition-all duration-300',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-primary-foreground text-xs font-black">AC</div>
            <span className="font-bold text-xl tracking-tight">آذین چاپ</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="text-slate-400 hover:text-white"
            aria-label="بستن منو"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                isActive(item.href)
                  ? 'bg-primary/10 text-primary border border-primary/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800 bg-[#0a0a0a]/50">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <LogOut size={18} />
            <span>خروج</span>
          </button>
        </div>
      </aside>

      <div className={cn('transition-all duration-300', sidebarOpen ? 'pl-64' : 'pl-0')}>
        <header className="sticky top-0 z-40 h-16 border-b border-slate-800 bg-[#0a0a0a]/80 backdrop-blur flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-slate-400 hover:text-white lg:hidden"
              aria-label="باز کردن منو"
            >
              <Menu size={20} />
            </button>
            <h1 className="font-bold text-lg tracking-tight">
              {NAV_ITEMS.find((item) => isActive(item.href))?.label || 'پنل مدیریت'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
            >
              <ChevronLeft size={14} className="mr-1" />
              مشاهده وب‌سایت
            </a>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-400 hover:text-primary transition-colors"
            >
              <LogOut size={16} />
              خروج
            </button>
          </div>
        </header>

        <main className="p-6 sm:p-8 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
