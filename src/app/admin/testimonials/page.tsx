'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, Quote } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Testimonial = Record<string, any>;

const emptyTestimonial = {
  authorName: '', authorTitleFa: '', authorTitleEn: '',
  quoteFa: '', quoteEn: '', rating: 5, featured: false, published: false, sortOrder: 0,
  clientId: '',
};

export default function TestimonialsPage() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyTestimonial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/testimonials`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری تکیات ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((t) => {
    const fa = t.texts?.find((e: any) => e.locale === 'fa')?.quote || '';
    return `${t.authorName || ''} ${fa}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyTestimonial });
    setModalOpen(true);
  };

  const showEdit = (item: Testimonial) => {
    setEditing(item);
    const fa = item.texts?.find((e: any) => e.locale === 'fa') || {};
    const en = item.texts?.find((e: any) => e.locale === 'en') || {};
    setForm({
      authorName: item.authorName || '', authorTitleFa: item.authorTitleFa || '', authorTitleEn: item.authorTitleEn || '',
      quoteFa: fa.quote || '', quoteEn: en.quote || '',
      rating: item.rating || 5, featured: item.featured, published: item.published,
      sortOrder: item.sortOrder || 0, clientId: item.clientId || '',
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, ...(editing ? { id: editing.id } : {}) };
      const res = await fetch(`${BASE_PATH}/api/admin/testimonials`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'تکیه اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Testimonial) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/testimonials`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      setItems(items.filter((t) => t.id !== item.id));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    }
  };

  const stars = (rating: number) => Array.from({ length: 5 }, (_, i) => i < rating);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">مدیریت تکیات مشتریان</h1>
          <p className="text-slate-400">نظرات و تکیات مشتریان را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن تکیه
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
              placeholder="جستجو در تکیات..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Quote size={32} className="mb-3 opacity-50" />
            <p>تکیه پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((e: any) => e.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-16 flex-shrink-0 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center">
                    <Quote size={24} className="text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{item.authorName || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.authorTitleFa || '—'}</p>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-amber-400">
                    {stars(item.rating || 0).map((_, i) => (i < (item.rating || 0) ? '★' : '☆'))}
                  </div>
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    item.published ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  )}>
                    {item.published ? 'منتشر شده' : 'پیش‌نویس'}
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
          <div className="bg-[#0a0a0a] rounded-2xl border border-slate-800 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white">{editing ? 'ویرایش تکیه' : 'افزودن تکیه'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">نام نویسنده *</label>
                  <Input required value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">عنوان شغلی (فارسی)</label>
                  <Input dir="ltr" value={form.authorTitleFa} onChange={(e) => setForm({ ...form, authorTitleFa: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">عنوان شغلی (English)</label>
                <Input dir="ltr" value={form.authorTitleEn} onChange={(e) => setForm({ ...form, authorTitleEn: e.target.value })} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">متن تکیه (فارسی) *</label>
                  <textarea rows={4} required className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.quoteFa} onChange={(e) => setForm({ ...form, quoteFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Testimonial quote (English)</label>
                  <textarea dir="ltr" rows={4} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.quoteEn} onChange={(e) => setForm({ ...form, quoteEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">امتیاز (1-5)</label>
                  <select value={String(form.rating || 5)} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm text-slate-300 focus:border-primary focus:outline-none w-full">
                    {[1,2,3,4,5].map((r) => (
                      <option key={r} value={r}>{r} ستاره</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">ترتیب نمایش</label>
                  <Input type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-24" />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-primary" />
                  تکیه منتخب
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="accent-primary" />
                  منتشر در سایت
                </label>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت تکیه'}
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
