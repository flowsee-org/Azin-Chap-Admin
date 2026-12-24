'use client';

import { useEffect, useState } from 'react';
import { LayoutDashboard, Inbox, Boxes, BookOpen, Users, Activity, FileText, Building2, Award, Quote, ShieldCheck, Image } from 'lucide-react';
import { BASE_PATH } from '@/lib/assets';

const STATS = [
  { label: 'محصولات', icon: Boxes, value: '0', change: '+12%' },
  { label: 'مقالات', icon: BookOpen, value: '0', change: '+8%' },
  { label: 'مشتریان', icon: Users, value: '0', change: '+5%' },
  { label: 'درخواست‌ها', icon: Inbox, value: '0', change: '+15%' },
  { label: 'خدمات', icon: Activity, value: '0', change: '+10%' },
  { label: 'نمونه‌کارها', icon: Building2, value: '0', change: '+7%' },
  { label: 'گواهینامه‌ها', icon: Award, value: '0', change: '+3%' },
  { label: 'تکیات', icon: Quote, value: '0', change: '+6%' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(STATS.map(s => ({ ...s, loading: true })));

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [productsRes, articlesRes, clientsRes, inquiriesRes] = await Promise.all([
          fetch(`${BASE_PATH}/api/admin/content?type=products`),
          fetch(`${BASE_PATH}/api/admin/content?type=articles`),
          fetch(`${BASE_PATH}/api/admin/content?type=clients`),
          fetch(`${BASE_PATH}/api/admin/inquiries`),
        ]);
        const [products, articles, clients, inquiries] = await Promise.all([
          productsRes.json(),
          articlesRes.json(),
          clientsRes.json(),
          inquiriesRes.json(),
        ]);

        setStats([
          { label: 'محصولات', icon: Boxes, value: products.items?.length || 0, change: '+12%', loading: false },
          { label: 'مقالات', icon: BookOpen, value: articles.items?.length || 0, change: '+8%', loading: false },
          { label: 'مشتریان', icon: Users, value: clients.items?.length || 0, change: '+5%', loading: false },
          { label: 'درخواست‌ها', icon: Inbox, value: inquiries.totalCount || 0, change: '+15%', loading: false },
          { label: 'خدمات', icon: Activity, value: 0, change: '+10%', loading: false },
          { label: 'نمونه‌کارها', icon: Building2, value: 0, change: '+7%', loading: false },
          { label: 'گواهینامه‌ها', icon: Award, value: 0, change: '+3%', loading: false },
          { label: 'تکیات', icon: Quote, value: 0, change: '+6%', loading: false },
        ]);
      } catch {
        setStats(STATS.map(s => ({ ...s, loading: false })));
      }
    };
    loadStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white tracking-tight">نمای کلی</h1>
        <p className="mt-2 text-slate-400">مشاهده وضعیت کلی محتوای وب‌سایت آذین چاپ</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">{stat.label}</p>
                <p className="mt-1 text-2xl font-black text-white">{stat.loading ? '—' : stat.value}</p>
                <p className="text-[10px] text-green-400">{stat.change}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <stat.icon size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-xl font-black text-white mb-4">دریافت‌های تازه</h2>
          <p className="text-slate-400 text-sm">درخواست‌های استعلام اخیر در این بخش نمایش داده می‌شوند.</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-xl font-black text-white mb-4">محصولات اخیر</h2>
          <p className="text-slate-400 text-sm">آخرین محصولات اضافه‌شده به کاتالوگ.</p>
        </div>
      </div>
    </div>
  );
}
