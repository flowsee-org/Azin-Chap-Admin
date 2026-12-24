'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, Building2, Image } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Project = Record<string, any>;

const emptyProject = {
  titleFa: '', titleEn: '', slug: '', summaryFa: '', summaryEn: '',
  descriptionFa: '', descriptionEn: '', status: 'DRAFT', featured: false, sortOrder: 0,
  coverId: '', coverPreview: '', imageIds: [], imagePreviews: [],
  industryFa: '', industryEn: '', completionDate: '',
  metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
};

export default function PortfolioPage() {
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyProject);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/portfolio`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری نمونه‌کارها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((p) => {
    const fa = p.texts?.find((t: any) => t.locale === 'fa')?.title || '';
    return `${fa} ${p.slug || ''} ${p.industryFa || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyProject });
    setModalOpen(true);
  };

  const showEdit = (item: Project) => {
    setEditing(item);
    const fa = item.texts?.find((t: any) => t.locale === 'fa') || {};
    const en = item.texts?.find((t: any) => t.locale === 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      summaryFa: fa.summary || '', summaryEn: en.summary || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      status: item.status, featured: item.featured, sortOrder: item.sortOrder || 0,
      coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      imageIds: item.images?.map((img: any) => img.mediaId) || [],
      imagePreviews: item.images?.map((img: any) => img.media?.publicUrl).filter(Boolean) || [],
      industryFa: fa.industry || '', industryEn: '',
      completionDate: item.completionDate ? String(item.completionDate).slice(0, 10) : '',
      metaTitleFa: item.seo?.metaTitleFa || '', metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '', metaDescriptionEn: item.seo?.metaDescriptionEn || '',
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { ...form, ...(editing ? { id: editing.id } : {}) };
      delete payload.coverPreview;
      delete payload.imagePreviews;
      const res = await fetch(`${BASE_PATH}/api/admin/portfolio`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'نمونه‌کار اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Project) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/portfolio`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      setItems(items.filter((p) => p.id !== item.id));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">مدیریت نمونه‌کارها</h1>
          <p className="text-slate-400">پروژه‌های انجام‌شده و پورتفوی را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن نمونه‌کار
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

      <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] shadow-sm overflow-hidden">
        <div className="border-b border-slate-800 p-4">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در نمونه‌کارها..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Building2 size={32} className="mb-3 opacity-50" />
            <p>نمونه‌کار پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((t: any) => t.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-24 flex-shrink-0 rounded-lg border border-slate-700 bg-slate-900 overflow-hidden">
                    {item.cover?.publicUrl ? (
                      <img src={item.cover.publicUrl} alt={fa?.title} className="h-full w-full object-cover" />
                    ) : (
                      <Building2 size={24} className="text-slate-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{fa?.title || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.industryFa || item.slug || '—'}</p>
                  </div>
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    item.status === 'PUBLISHED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  )}>
                    {item.status === 'PUBLISHED' ? 'منتشر شده' : 'پیش‌نویس'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => showEdit(item)} className="text-slate-400 hover:text-primary transition-colors" title="ویرایش">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(item)} className="text-slate-400 hover:text-red-400 transition-colors" title="حذف">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-[#0a0a0a] rounded-2xl border border-slate-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white">{editing ? 'ویرایش نمونه‌کار' : 'افزودن نمونه‌کار'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">عنوان پروژه (فارسی) *</label>
                  <Input required value={form.titleFa} onChange={(e) => setForm({ ...form, titleFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Project title (English)</label>
                  <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">لینک یکتا (Slug)</label>
                  <Input dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">تاریخ تکمیل</label>
                  <Input type="date" value={form.completionDate} onChange={(e) => setForm({ ...form, completionDate: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">حوزه فعالیت (فارسی)</label>
                  <Input dir="ltr" value={form.industryFa} onChange={(e) => setForm({ ...form, industryFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Industry (English)</label>
                  <Input dir="ltr" value={form.industryEn} onChange={(e) => setForm({ ...form, industryEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">توضیح کوتاه (فارسی)</label>
                  <textarea rows={3} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.summaryFa} onChange={(e) => setForm({ ...form, summaryFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Short description (English)</label>
                  <textarea dir="ltr" rows={3} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.summaryEn} onChange={(e) => setForm({ ...form, summaryEn: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">توضیح کامل (فارسی)</label>
                <textarea rows={4} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-primary" />
                  نمونه‌کار منتخب
                </label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm text-slate-300 focus:border-primary focus:outline-none">
                  <option value="DRAFT">پیش‌نویس</option>
                  <option value="PUBLISHED">منتشر شود</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت نمونه‌کار'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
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
