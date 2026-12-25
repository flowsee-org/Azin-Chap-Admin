'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { Plus, Search, Trash2, Pencil, LoaderCircle, FileText, BookOpen, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BASE_PATH } from '@/lib/assets';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { MediaUploadField } from '@/components/admin/MediaUploadField';

type Article = Record<string, any>;

const emptyArticle = {
  titleFa: '', titleEn: '', slug: '', categoryFa: '', categoryEn: '',
  excerptFa: '', excerptEn: '', contentFa: '', contentEn: '', authorName: '',
  readingMinutes: 4, status: 'DRAFT', coverId: '', coverPreview: '',
  tagsText: '', metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
  featured: false, priority: 0,
};

export default function ArticlesPage() {
  const [items, setItems] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyArticle);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/content?type=articles`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری مقالات ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((a) => {
    const fa = a.texts?.find((t: any) => t.locale === 'fa')?.title || '';
    return `${fa} ${a.slug || ''}`.toLowerCase().includes(query.toLowerCase());
  }), [items, query]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setError('');
  };

  const showNew = () => {
    setEditing(null);
    setError('');
    setForm({ ...emptyArticle });
    setModalOpen(true);
  };

  const showEdit = (item: Article) => {
    setEditing(item);
    setError('');
    const fa = item.texts?.find((t: any) => t.locale === 'fa') || {};
    const en = item.texts?.find((t: any) => t.locale === 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      categoryFa: item.category?.texts?.find((t: any) => t.locale === 'fa')?.name || '',
      categoryEn: item.category?.texts?.find((t: any) => t.locale === 'en')?.name || '',
      excerptFa: fa.excerpt || '', excerptEn: en.excerpt || '',
      contentFa: fa.content || '', contentEn: en.content || '',
      authorName: fa.authorName || '', readingMinutes: item.readingMinutes || 4,
      status: item.status, coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      tagsText: item.tags?.map((t: any) => t.name).join(', ') || '',
      metaTitleFa: item.seo?.metaTitleFa || '', metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '', metaDescriptionEn: item.seo?.metaDescriptionEn || '',
      featured: Boolean(item.featured), priority: Number(item.priority) || 0,
    });
    setModalOpen(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const tags = String(form.tagsText || '')
        .split(/[,،]/)
        .map((tag) => tag.trim())
        .filter(Boolean);
      const payload: Record<string, any> = { ...form, tags, type: 'article', ...(editing ? { id: editing.id } : {}) };
      delete payload.coverPreview;
      delete payload.tagsText;
      const res = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const payloadResult = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payloadResult.error || 'ذخیره انجام نشد.');
      const wasEditing = Boolean(editing);
      await load();
      setModalOpen(false);
      setEditing(null);
      setNotice(wasEditing ? 'تغییرات مقاله ذخیره شد.' : 'مقاله جدید اضافه شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره انجام نشد. لطفاً دوباره تلاش کنید.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Article) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      await fetch(`${BASE_PATH}/api/admin/content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'article', id: item.id }),
      });
      setItems(items.filter((a) => a.id !== item.id));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white/90">مدیریت مقالات</h1>
          <p className="text-gray-500 dark:text-slate-400">مقالات فارسی و انگلیسی را مدیریت کنید.</p>
        </div>
        <Button onClick={showNew} className="w-auto">
          <Plus size={18} /> افزودن مقاله
        </Button>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-emerald-400 hover:text-emerald-300"><X size={16} /></button>
        </div>
      )}
      {error && !modalOpen && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/3 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 dark:border-gray-800 p-4">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در مقالات..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400 dark:text-slate-500">
            <FileText size={32} className="mb-3 opacity-50" />
            <p>مقاله‌ای پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {filtered.map((item) => {
              const fa = item.texts?.find((t: any) => t.locale === 'fa');
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800/50 transition-colors">
                  <div className="h-16 w-16 flex-shrink-0 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-slate-900 flex items-center justify-center">
                    <BookOpen size={24} className="text-gray-500 dark:text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-white/90 truncate">{fa?.title || 'بدون عنوان'}</p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">{item.slug || '—'}</p>
                  </div>
                  {item.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold text-brand-600 dark:text-brand-400">
                      <Star size={11} /> ویژه
                    </span>
                  )}
                  {Number(item.priority) !== 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                      اولویت {Number(item.priority)}
                    </span>
                  )}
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeModal}>
          <div className="bg-white dark:bg-white/3 rounded-2xl border border-gray-200 dark:border-gray-800 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-gray-800 dark:text-white/90">{editing ? 'ویرایش مقاله' : 'افزودن مقاله'}</h2>
              <button onClick={closeModal} className="text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white/90"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-5">
              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
              )}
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
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">خلاصه (فارسی)</label>
                  <textarea rows={3} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none" value={form.excerptFa} onChange={(e) => setForm({ ...form, excerptFa: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">Excerpt (English)</label>
                  <textarea dir="ltr" rows={3} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none" value={form.excerptEn} onChange={(e) => setForm({ ...form, excerptEn: e.target.value })} />
                </div>
              </div>
              <div className="space-y-4">
                <RichTextEditor
                  label="متن کامل مقاله (فارسی)"
                  value={form.contentFa}
                  onChange={(html) => setForm((prev: Record<string, any>) => ({ ...prev, contentFa: html }))}
                  dir="rtl"
                  required
                  placeholder="متن مقاله فارسی را اینجا بنویسید…"
                />
                <RichTextEditor
                  label="Content (English)"
                  value={form.contentEn}
                  onChange={(html) => setForm((prev: Record<string, any>) => ({ ...prev, contentEn: html }))}
                  dir="ltr"
                  placeholder="Write the English article content here..."
                />
                <p className="text-[11px] leading-5 text-gray-400 dark:text-slate-500">
                  برای انتشار نسخه انگلیسی، عنوان و متن انگلیسی را کامل وارد کنید؛ در غیر این صورت نسخه انگلیسی از متن فارسی استفاده می‌کند.
                </p>
              </div>
              <MediaUploadField
                label="تصویر شاخص مقاله"
                mediaId={form.coverId}
                previewUrl={form.coverPreview}
                onChange={({ id, url }) => setForm({ ...form, coverId: id, coverPreview: url })}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">نام نویسنده</label>
                  <Input value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">زمان مطالعه (دقیقه)</label>
                  <Input type="number" min="1" max="180" value={form.readingMinutes} onChange={(e) => setForm({ ...form, readingMinutes: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">وضعیت انتشار</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-600 dark:text-slate-300 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none">
                    <option value="DRAFT">پیش‌نویس</option>
                    <option value="PUBLISHED">منتشر شود</option>
                  </select>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-slate-950/50 p-4">
                <p className="mb-3 text-sm font-bold text-gray-800 dark:text-white/90">نمایش و اولویت در صفحه اصلی و بلاگ</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">اولویت نمایش</label>
                    <Input
                      type="number"
                      min="-9999"
                      max="9999"
                      dir="ltr"
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 0 })}
                    />
                    <p className="mt-1 text-[11px] leading-5 text-gray-400 dark:text-slate-500">
                      عدد بزرگ‌تر زودتر نمایش داده می‌شود (مثلاً ۱۰ بالاتر از ۰).
                    </p>
                  </div>
                  <label className="flex items-start gap-2 pt-1 text-sm text-gray-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(form.featured)}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="mt-1 h-4 w-4 rounded border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-slate-900 accent-[hsl(var(--primary))]"
                    />
                    <span>
                      مقاله ویژه
                      <span className="block text-[11px] leading-5 text-gray-400 dark:text-slate-500">
                        مقالات ویژه در کنار اولویت، پیش از سایر مقالات نمایش داده می‌شوند.
                      </span>
                    </span>
                  </label>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3 p-4">
                <p className="mb-3 text-sm font-bold text-gray-800 dark:text-white/90">تنظیمات سئو (SEO)</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">عنوان سئو (فارسی)</label>
                    <Input value={form.metaTitleFa} onChange={(e) => setForm({ ...form, metaTitleFa: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">Meta Title (English)</label>
                    <Input dir="ltr" value={form.metaTitleEn} onChange={(e) => setForm({ ...form, metaTitleEn: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">توضیحات متا (فارسی)</label>
                    <textarea rows={2} className="w-full rounded-[10px] border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-800 dark:text-white/90 focus:border-brand-300 focus:outline-none" value={form.metaDescriptionFa} onChange={(e) => setForm({ ...form, metaDescriptionFa: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">Meta Description (English)</label>
                    <textarea dir="ltr" rows={2} className="w-full rounded-[10px] border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-800 dark:text-white/90 focus:border-brand-300 focus:outline-none" value={form.metaDescriptionEn} onChange={(e) => setForm({ ...form, metaDescriptionEn: e.target.value })} />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-slate-300 mb-1">برچسب‌ها (با ویرگول)</label>
                <Input value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} placeholder="چاپ، بسته‌بندی، مقوا" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={closeModal} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white/90 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800 transition-colors">انصراف</button>
                <Button type="submit" disabled={saving} className="w-auto">
                  {saving ? <LoaderCircle className="h-5 w-5 animate-spin" /> : null}
                  {saving ? 'ذخیره...' : editing ? 'ذخیره تغییرات' : 'افزودن مقاله'}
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
