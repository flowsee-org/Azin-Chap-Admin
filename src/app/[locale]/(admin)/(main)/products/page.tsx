'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, ChevronLeft, LogOut, LoaderCircle, FileImage, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { MediaUploadField, GalleryUploadField } from '@/components/admin/MediaUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type Product = Record<string, any>;

const emptyProduct = {
  titleFa: '', titleEn: '', slug: '', categoryFa: '', categoryEn: '',
  specCode: '', sortOrder: 0,
  summaryFa: '', summaryEn: '', descriptionFa: '', descriptionEn: '',
  status: 'DRAFT', featured: false, coverId: '', coverPreview: '', imageIds: [], imagePreviews: [],
};

export default function ProductsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/content?type=products`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری محصولات ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((p) => {
    const fa = p.texts?.find((t: any) => t.locale === 'fa')?.title || '';
    return `${fa} ${p.slug || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const showNew = () => {
    setEditing(null);
    setForm({ ...emptyProduct });
    setModalOpen(true);
  };

  const showEdit = (item: Product) => {
    setEditing(item);
    const fa = item.texts?.find((t: any) => t.locale === 'fa') || {};
    const en = item.texts?.find((t: any) => t.locale === 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      categoryFa: item.category?.texts?.find((t: any) => t.locale === 'fa')?.name || '',
      categoryEn: item.category?.texts?.find((t: any) => t.locale === 'en')?.name || '',
      summaryFa: fa.summary || '', summaryEn: en.summary || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      specCode: item.specCode || '', sortOrder: item.sortOrder || 0,
      status: item.status, featured: item.featured,
      coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      imageIds: item.images?.map((img: any) => img.mediaId) || [],
      imagePreviews: item.images?.map((img: any) => img.media?.publicUrl).filter(Boolean) || [],
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { ...form, type: 'product', ...(editing ? { id: editing.id } : {}) };
      delete payload.coverPreview;
      delete payload.imagePreviews;
      const res = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات ذخیره شد.' : 'محصول اضافه شد.');
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Product) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'product', id: item.id }),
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
          <h1 className="text-2xl font-black text-gray-800 dark:text-white/90">مدیریت محصولات</h1>
          <p className="text-gray-500 dark:text-slate-400">محصولات کاتالوگ آذین چاپ را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن محصول
        </Button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-emerald-400 hover:text-emerald-300"><X size={16} /></button>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/3 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 dark:border-gray-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در محصولات..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400 dark:text-slate-500">
            <FileImage size={32} className="mb-3 opacity-50" />
            <p>محصولی پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((t: any) => t.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-24 flex-shrink-0 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-slate-900 overflow-hidden">
                    {item.cover?.publicUrl ? (
                      <img src={resolveAssetUrl(item.cover.publicUrl)} alt={fa?.title} className="h-full w-full object-cover" />
                    ) : (
                      <Boxes size={24} className="text-gray-500 dark:text-slate-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-white/90 truncate">{fa?.title || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{item.slug || '—'}</p>
                  </div>
                  <span className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    item.status === 'PUBLISHED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  )}>
                    {item.status === 'PUBLISHED' ? 'منتشر شده' : 'پیش‌نویس'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => showEdit(item)} className="text-gray-500 dark:text-slate-400 hover:text-brand-600 dark:text-brand-400 transition-colors" title="ویرایش">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(item)} className="text-gray-500 dark:text-slate-400 hover:text-red-600 dark:text-red-400 transition-colors" title="حذف">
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
          <div className="bg-white dark:bg-white/3 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-gray-800 dark:text-white/90">{editing ? 'ویرایش محصول' : 'افزودن محصول'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white/90"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">عنوان فارسی *</label>
                  <Input required value={form.titleFa} onChange={(e) => setForm({ ...form, titleFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">عنوان انگلیسی</label>
                  <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">لینک یکتا (Slug)</label>
                <Input dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">دسته‌بندی فارسی</label>
                  <Input value={form.categoryFa} onChange={(e) => setForm({ ...form, categoryFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">Category (English)</label>
                  <Input dir="ltr" value={form.categoryEn} onChange={(e) => setForm({ ...form, categoryEn: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">کد فنی محصول</label>
                  <Input dir="ltr" value={form.specCode} onChange={(e) => setForm({ ...form, specCode: e.target.value })} placeholder="AC-PP-03" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">ترتیب نمایش</label>
                  <Input type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">توضیح کوتاه (فارسی)</label>
                    <textarea rows={3} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none" value={form.summaryFa} onChange={(e) => setForm({ ...form, summaryFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">Short description (English)</label>
                  <textarea dir="ltr" rows={3} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none" value={form.summaryEn} onChange={(e) => setForm({ ...form, summaryEn: e.target.value })} />
                </div>
              </div>

              <div className="space-y-4">
                <RichTextEditor
                  label="توضیحات کامل محصول (فارسی)"
                  value={form.descriptionFa}
                  onChange={(html) => setForm((prev: Record<string, any>) => ({ ...prev, descriptionFa: html }))}
                  dir="rtl"
                  placeholder="توضیحات کامل محصول فارسی را اینجا بنویسید…"
                />
                <RichTextEditor
                  label="Full description (English)"
                  value={form.descriptionEn}
                  onChange={(html) => setForm((prev: Record<string, any>) => ({ ...prev, descriptionEn: html }))}
                  dir="ltr"
                  placeholder="Write the full English product description here..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <MediaUploadField
                  label="تصویر شاخص"
                  mediaId={form.coverId}
                  previewUrl={form.coverPreview}
                  onChange={({ id, url }) => setForm({ ...form, coverId: id, coverPreview: url })}
                />
                <GalleryUploadField
                  label="گالری تصاویر"
                  mediaIds={form.imageIds}
                  previews={form.imagePreviews}
                  onChange={({ ids, previews }) => setForm({ ...form, imageIds: ids, imagePreviews: previews })}
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="accent-brand-500" />
                  محصول منتخب
                </label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-600 dark:text-slate-300 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none">
                  <option value="DRAFT">پیش‌نویس</option>
                  <option value="PUBLISHED">منتشر شود</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white/90 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'افزودن محصول'}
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
