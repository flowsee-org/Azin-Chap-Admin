'use client';

import { useCallback, useEffect, useState, FormEvent } from 'react';
import { ChevronLeft, LoaderCircle, LogOut, ShieldCheck, Phone, Plus } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Company = Record<string, any>;

export default function CompanyPage() {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/company`, { cache: 'no-store' });
      const data = await res.json();
      setCompany(data.item || null);
    } catch {
      setError('بارگذاری اطلاعات شرکت ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const getTranslation = (locale: 'fa' | 'en') => {
    if (!company) return {};
    return company.translations?.find((t: any) => t.locale === locale) || {};
  };

  const fa = getTranslation('fa');
  const en = getTranslation('en');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const payload: Record<string, any> = {
        brandName: formData.get('brandName') || company?.brandName || '',
        legalName: formData.get('legalName') || company?.legalName || '',
        websiteUrl: formData.get('websiteUrl') || company?.websiteUrl || '',
        foundedYear: formData.get('foundedYear') || company?.foundedYear || '',
        logoId: company?.logoId || '',
        taglineFa: formData.get('taglineFa') || fa.tagline || '',
        taglineEn: formData.get('taglineEn') || getTranslation('en').tagline || '',
        aboutShortFa: formData.get('aboutShortFa') || fa.aboutShort || '',
        aboutShortEn: formData.get('aboutShortEn') || getTranslation('en').aboutShort || '',
        aboutLongFa: formData.get('aboutLongFa') || fa.aboutLong || '',
        aboutLongEn: formData.get('aboutLongEn') || getTranslation('en').aboutLong || '',
        missionFa: formData.get('missionFa') || fa.mission || '',
        missionEn: formData.get('missionEn') || getTranslation('en').mission || '',
        visionFa: formData.get('visionFa') || fa.vision || '',
        visionEn: formData.get('visionEn') || getTranslation('en').vision || '',
      };
      const res = await fetch(`${BASE_PATH}/api/admin/company`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      const data = await res.json();
      setCompany(data.item);
      setNotice('اطلاعات شرکت ذخیره شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await fetch(`${BASE_PATH}/api/admin/logout`, { method: 'POST' });
    window.location.replace(`${BASE_PATH}/admin/login`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">اطلاعات شرکت</h1>
          <p className="text-slate-400">برند، تماس‌ها، آدرس‌ها، ساعت کار و شاخص‌های شرکت را مدیریت کنید.</p>
        </div>
        <Button onClick={logout} variant="outline" className="w-auto">
          <LogOut size={16} /> خروج
        </Button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-emerald-400 hover:text-emerald-300"><X size={16} /></button>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">{error}</div>
      )}

      <form onSubmit={save} className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-lg font-bold text-white mb-4">اطلاعات برند</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">نام برند *</label>
              <Input name="brandName" defaultValue={company?.brandName || ''} className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">نام قانونی</label>
              <Input name="legalName" defaultValue={company?.legalName || ''} className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">وب‌سایت</label>
              <Input name="websiteUrl" type="url" dir="ltr" defaultValue={company?.websiteUrl || ''} className="w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">سال تاسیس</label>
              <Input name="foundedYear" type="number" defaultValue={company?.foundedYear || ''} className="w-full" />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-sm font-medium text-slate-300 mb-1">زیرعنوان (فارسی)</label>
              <Input defaultValue={fa.tagline || ''} className="w-full" />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-sm font-medium text-slate-300 mb-1">Tagline (English)</label>
              <Input defaultValue={en.tagline || ''} className="w-full" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-lg font-bold text-white mb-4">تماس‌ها</h2>
          <div className="space-y-3">
            {(company?.contacts || []).map((c: any, i: number) => (
              <div key={c.id || i} className="grid gap-2 sm:grid-cols-4 items-center p-3 rounded-lg border border-slate-700 bg-[#0a0a0a]">
                <input defaultValue={c.type || 'phone'} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" />
                <input defaultValue={c.label || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="عنوان" />
                <input defaultValue={c.value || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="مقدار" />
                <label className="flex items-center gap-1 text-xs text-slate-300 cursor-pointer">
                  <input type="checkbox" defaultChecked={c.isPrimary} className="accent-primary" />
                  اصلی
                </label>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="w-auto">
              <Plus size={14} /> افزودن تماس
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-lg font-bold text-white mb-4">آدرس‌ها</h2>
          <div className="space-y-3">
            {(company?.addresses || []).map((a: any, i: number) => (
              <div key={a.id || i} className="grid gap-2 sm:grid-cols-4 items-center p-3 rounded-lg border border-slate-700 bg-[#0a0a0a]">
                <input defaultValue={a.kind || 'office'} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="نوع" />
                <input defaultValue={a.label || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="عنوان" />
                <input defaultValue={a.addressFa || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="آدرس فارسی" />
                <input defaultValue={a.addressEn || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="Address (en)" />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="w-auto">
              <Plus size={14} /> افزودن آدرس
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-lg font-bold text-white mb-4">ساعت کار</h2>
          <div className="space-y-2">
            {[0, 1, 2, 3, 4, 5, 6].map((dow) => {
              const h = (company?.hours || []).find((item: any) => item.dayOfWeek === dow) || {};
              const dayNames = ['دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه', 'یک‌شنبه'];
              return (
                <div key={dow} className="grid gap-2 sm:grid-cols-5 items-center p-3 rounded-lg border border-slate-700 bg-[#0a0a0a]">
                  <span className="text-sm font-medium text-slate-300">{dayNames[dow]}</span>
                  <input defaultValue={h.opensAt || ''} type="time" className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" />
                  <input defaultValue={h.closesAt || ''} type="time" className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" />
                  <label className="flex items-center gap-1 text-xs text-slate-300 cursor-pointer">
                    <input type="checkbox" defaultChecked={h.isClosed} className="accent-primary" />
                    تعطیل
                  </label>
                  <input defaultValue={h.noteFa || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="یادداشت" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] p-6">
          <h2 className="text-lg font-bold text-white mb-4">شاخص‌ها</h2>
          <div className="space-y-2">
            {(company?.metrics || []).map((m: any, i: number) => (
              <div key={m.id || i} className="grid gap-2 sm:grid-cols-6 items-center p-3 rounded-lg border border-slate-700 bg-[#0a0a0a]">
                <input defaultValue={m.key || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="کلید" />
                <input defaultValue={m.value ?? ''} type="number" className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" />
                <input defaultValue={m.labelFa || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="لیبل فارسی" />
                <input defaultValue={m.labelEn || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="Label (en)" />
                <input defaultValue={m.suffixFa || ''} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-2 py-1.5 text-sm" placeholder="پسوند فارسی" />
                <label className="flex items-center gap-1 text-xs text-slate-300 cursor-pointer">
                  <input type="checkbox" defaultChecked={m.visible !== false} className="accent-primary" />
                  نمایش
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4">
          <Button type="submit" disabled={saving} className="w-auto">
            {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ShieldCheck size={16} />}
            ذخیره تمام تغییرات
          </Button>
        </div>
      </form>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

function X({ size }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18" /><path d="M6 6l12 12" />
    </svg>
  );
}
