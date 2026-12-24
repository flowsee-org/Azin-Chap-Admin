'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, Award } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Certification = Record<string, any>;

const emptyCert = {
  titleFa: '', titleEn: '', code: '', issuerReference: '',
  issuerFa: '', issuerEn: '', descriptionFa: '', descriptionEn: '',
  active: true, sortOrder: 0, issuedAt: '', expiresAt: '', documentId: '', documentPreview: '',
};

export default function CertificationsPage() {
  const [items, setItems] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyCert);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/certifications`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری گواهینامه‌ها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((c) => {
    const fa = c.texts?.find((t: any) => t.locale === 'fa')?.title || '';
    return `${fa} ${c.code || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyCert });
    setModalOpen(true);
  };

  const showEdit = (item: Certification) => {
    setEditing(item);
    const fa = item.texts?.find((t: any) => t.locale === 'fa') || {};
    const en = item.texts?.find((t: any) => t.locale === 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '',
      code: item.code || '', issuerReference: item.issuerReference || '',
      issuerFa: fa.issuer || '', issuerEn: en.issuer || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      active: item.active, sortOrder: item.sortOrder || 0,
      issuedAt: item.issuedAt ? String(item.issuedAt).slice(0, 10) : '',
      expiresAt: item.expiresAt ? String(item.expiresAt).slice(0, 10) : '',
      documentId: item.documentId || '', documentPreview: item.document?.publicUrl || '',
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { ...form, ...(editing ? { id: editing.id } : {}) };
      delete payload.documentPreview;
      const res = await fetch(`${BASE_PATH}/api/admin/certifications`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'گواهینامه اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Certification) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/certifications`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      setItems(items.filter((c) => c.id !== item.id));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">مدیریت گواهینامه‌ها</h1>
          <p className="text-slate-400">گواهینامه‌ها و افتخارات آذین چاپ را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن گواهینامه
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
              placeholder="جستجو در گواهینامه‌ها..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Award size={32} className="mb-3 opacity-50" />
            <p>گواهینامه پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((t: any) => t.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-16 flex-shrink-0 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center">
                    <Award size={24} className="text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{fa?.title || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.code || item.issuerReference || '—'}</p>
                  </div>
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    item.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-600/20 text-slate-400'
                  )}>
                    {item.active ? 'فعال' : 'غیرفعال'}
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
              <h2 className="text-xl font-black text-white">{editing ? 'ویرایش گواهینامه' : 'افزودن گواهینامه'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">عنوان گواهینامه (فارسی) *</label>
                  <Input required value={form.titleFa} onChange={(e) => setForm({ ...form, titleFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Certification title (English)</label>
                  <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">کد گواهینامه</label>
                  <Input dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">مرجع صادر‌کننده</label>
                  <Input dir="ltr" value={form.issuerReference} onChange={(e) => setForm({ ...form, issuerReference: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">صادر‌کننده (فارسی)</label>
                  <Input dir="ltr" value={form.issuerFa} onChange={(e) => setForm({ ...form, issuerFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Issuer (English)</label>
                  <Input dir="ltr" value={form.issuerEn} onChange={(e) => setForm({ ...form, issuerEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">تاریخ صدور</label>
                  <Input type="date" value={form.issuedAt} onChange={(e) => setForm({ ...form, issuedAt: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">تاریخ انقضا</label>
                  <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">توضیحات (فارسی)</label>
                  <textarea rows={4} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Description (English)</label>
                  <textarea dir="ltr" rows={4} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">فایل گواهینامه</label>
                <input type="file" accept="application/pdf,image/jpeg,image/png" className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90" />
                {form.documentPreview && (
                  <div className="mt-2 flex items-center gap-2">
                    <a href={form.documentPreview} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">مشاهده فایل</a>
                    <button type="button" onClick={() => setForm({ ...form, documentId: '', documentPreview: '' })} className="text-xs text-red-400 hover:text-red-300">حذف</button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-primary" />
                  فعال در سایت
                </label>
                <label className="block text-sm font-medium text-slate-300 mb-1 mt-2">
                  ترتیب نمایش
                </label>
                <Input type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-24" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت گواهینامه'}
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
