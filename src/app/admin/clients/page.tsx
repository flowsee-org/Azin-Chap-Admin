'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, Image, Users } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

type Client = Record<string, any>;

const emptyClient = {
  name: '', websiteUrl: '', industryFa: '', industryEn: '',
  descriptionFa: '', descriptionEn: '', logoId: '', logoPreview: '',
  featured: false, active: true, sortOrder: 0,
};

export default function ClientsPage() {
  const [items, setItems] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyClient);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/content?type=clients`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری مشتریان ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((c) => {
    return `${c.name || ''} ${c.industryFa || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyClient });
    setModalOpen(true);
  };

  const showEdit = (item: Client) => {
    setEditing(item);
    setForm({
      name: item.name || '', websiteUrl: item.websiteUrl || '',
      industryFa: item.industryFa || '', industryEn: item.industryEn || '',
      descriptionFa: item.descriptionFa || '', descriptionEn: item.descriptionEn || '',
      logoId: item.logoId || '', logoPreview: item.logo?.publicUrl || '',
      featured: item.featured, active: item.active, sortOrder: item.sortOrder || 0,
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { ...form, type: 'client', ...(editing ? { id: editing.id } : {}) };
      delete payload.logoPreview;
      const res = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'مشتری اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Client) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'client', id: item.id }),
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
          <h1 className="text-2xl font-black text-white">مدیریت مشتریان و شرکا</h1>
          <p className="text-slate-400">لوگو و اطلاعات برندهای شریک را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن مشتری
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
              placeholder="جستجو در مشتریان..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Users size={32} className="mb-3 opacity-50" />
            <p>مشتری پیدا نشد</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 p-4">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-col items-center gap-2 p-3 rounded-lg border border-slate-800 bg-[#0a0a0a] hover:border-primary/50 transition-colors">
                <div className="h-12 w-12 rounded-lg border border-slate-700 bg-[#0a0a0a] flex items-center justify-center overflow-hidden">
                  {item.logo?.publicUrl ? (
                    <img src={item.logo.publicUrl} alt={item.name} className="h-full w-full object-contain p-1" />
                  ) : (
                    <Image size={20} className="text-slate-600" />
                  )}
                </div>
                <p className="text-xs font-medium text-white truncate" title={item.name}>{item.name}</p>
                <p className="text-[10px] text-slate-500 truncate">{item.industryFa || '—'}</p>
                <span className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    item.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-600/20 text-slate-400'
                )}>
                  {item.active ? 'فعال' : 'غیرفعال'}
                </span>
                <div className="flex items-center gap-1 mt-2">
                  <button onClick={() => showEdit(item)} className="text-slate-400 hover:text-primary transition-colors p-1.5" title="ویرایش">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => remove(item)} className="text-slate-400 hover:text-red-400 transition-colors p-1.5" title="حذف">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-[#0a0a0a] rounded-2xl border border-slate-800 w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white">{editing ? 'ویرایش مشتری' : 'افزودن مشتری'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">نام مشتری *</label>
                  <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">وب‌سایت</label>
                  <Input dir="ltr" type="url" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">حوزه فعالیت (فارسی)</label>
                  <Input value={form.industryFa} onChange={(e) => setForm({ ...form, industryFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Industry (English)</label>
                  <Input dir="ltr" value={form.industryEn} onChange={(e) => setForm({ ...form, industryEn: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">توضیحات (فارسی)</label>
                  <textarea rows={3} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Description (English)</label>
                  <textarea dir="ltr" rows={3} className="w-full rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm focus:border-primary focus:outline-none" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">لوگوی مشتری</label>
                <div className="flex items-center gap-3">
                  <input type="file" accept="image/*" className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90" />
                  {form.logoPreview && (
                    <div className="relative">
                      <img src={form.logoPreview} alt="پیش‌نمایش" className="h-12 w-24 rounded object-cover" />
                      <button type="button" onClick={() => setForm({ ...form, logoId: '', logoPreview: '' })} className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-red-500 flex items-center justify-center text-xs text-white" aria-label="حذف لوگو">
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-primary" />
                  فعال در سایت
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-primary" />
                  مشتری منتخب
                </label>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">ترتیب نمایش</label>
                <Input type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-24" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'ثبت مشتری'}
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
