'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, FileText, Activity } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Machine = Record<string, any>;

const emptyMachine = {
  nameFa: '', nameEn: '', slug: '', model: '', manufacturer: '', origin: '', maxFormat: '',
  type: 'OTHER', active: true, sortOrder: 0,
  speedFa: '', speedEn: '', descriptionFa: '', descriptionEn: '',
};

export default function MachinesPage() {
  const [items, setItems] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Machine | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyMachine);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/machines`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری دستگاه‌ها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((m) => {
    const fa = m.texts?.find((t: any) => t.locale === 'fa')?.name || '';
    return `${fa} ${m.model || ''} ${m.slug || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyMachine });
    setModalOpen(true);
  };

  const showEdit = (item: Machine) => {
    setEditing(item);
    const fa = item.texts?.find((t: any) => t.locale === 'fa') || {};
    const en = item.texts?.find((t: any) => t.locale === 'en') || {};
    setForm({
      nameFa: fa.name || '', nameEn: en.name || '', slug: item.slug || '',
      model: item.model || '', manufacturer: item.manufacturer || '', origin: item.origin || '',
      maxFormat: item.maxFormat || '', type: item.type || 'OTHER', active: item.active,
      sortOrder: item.sortOrder || 0, speedFa: fa.speed || '', speedEn: en.speed || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, ...(editing ? { id: editing.id } : {}) };
      const res = await fetch(`${BASE_PATH}/api/admin/machines`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'دستگاه اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Machine) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/machines`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      setItems(items.filter((m) => m.id !== item.id));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    }
  };

  const MACHINE_TYPES = [
    { value: 'OFFSET', label: 'آفست' },
    { value: 'DIE_CUT', label: 'برش تخته‌ای' },
    { value: 'RIGID_BOX', label: 'صندوق سخت' },
    { value: 'FINISHING', label: 'پرسان' },
    { value: 'OTHER', label: 'سایر' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">مدیریت دستگاه‌ها</h1>
          <p className="text-slate-400">لیست تجهیزات و ماشین‌آلات تولیدی را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن دستگاه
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
              placeholder="جستجو در دستگاه‌ها..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <FileText size={32} className="mb-3 opacity-50" />
            <p>دستگاه پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((t: any) => t.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-16 flex-shrink-0 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center">
                    <Activity size={24} className="text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{fa?.name || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.model || item.slug || '—'}</p>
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
          <div className="bg-[#0a0a0a] rounded-2xl border border-slate-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white">{editing ? 'ویرایش دستگاه' : 'افزودن دستگاه'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">نام دستگاه (فارسی) *</label>
                  <Input required value={form.nameFa} onChange={(e) => setForm({ ...form, nameFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Machine name (English)</label>
                  <Input dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">لینک یکتا (Slug)</label>
                  <Input dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">مدل</label>
                  <Input dir="ltr" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">سازنده</label>
                  <Input dir="ltr" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">مبدا</label>
                  <Input dir="ltr" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">حد عرض چاپ</label>
                  <Input dir="ltr" value={form.maxFormat} onChange={(e) => setForm({ ...form, maxFormat: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">نوع دستگاه</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm text-slate-300 focus:border-primary focus:outline-none w-full">
                    {MACHINE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">سرعت (فارسی)</label>
                  <Input dir="ltr" value={form.speedFa} onChange={(e) => setForm({ ...form, speedFa: e.target.value })} placeholder="۵۰۰۰ عدد در ساعت" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Speed (English)</label>
                  <Input dir="ltr" value={form.speedEn} onChange={(e) => setForm({ ...form, speedEn: e.target.value })} placeholder="5000 pcs/hour" />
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
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت دستگاه'}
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
