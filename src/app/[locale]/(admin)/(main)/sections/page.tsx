'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  History,
  Layers,
  LoaderCircle,
  RotateCcw,
  Save,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BASE_PATH } from '@/lib/assets';
import { SectionFieldEditor } from '@/components/admin/SectionFieldEditor';

type Section = {
  id: string;
  key: string;
  page: string;
  groupFa: string;
  labelFa: string;
  labelEn: string;
  descriptionFa: string | null;
  sortOrder: number;
  active: boolean;
  dataFa: Record<string, unknown>;
  dataEn: Record<string, unknown>;
  updatedAt: string;
};

type Revision = {
  id: string;
  action: string;
  dataFa: Record<string, unknown>;
  dataEn: Record<string, unknown>;
  createdAt: string;
};

const PAGE_LABELS: Record<string, string> = {
  global: 'تنظیمات کلی',
  home: 'صفحه اصلی',
  about: 'درباره ما',
  products: 'محصولات',
  portfolio: 'نمونه‌کارها و مشتریان',
  blog: 'مقالات',
  certifications: 'گواهینامه‌ها',
  capabilities: 'توانمندی‌ها',
  contact: 'تماس و پشتیبانی',
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || '';

export default function SectionsPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [langTab, setLangTab] = useState<'fa' | 'en'>('fa');
  const [dataFa, setDataFa] = useState<Record<string, unknown>>({});
  const [dataEn, setDataEn] = useState<Record<string, unknown>>({});
  const [active, setActive] = useState(true);
  const [rawMode, setRawMode] = useState(false);
  const [rawFa, setRawFa] = useState('');
  const [rawEn, setRawEn] = useState('');
  const [rawError, setRawError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);

  const load = useCallback(async (keepKey?: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بارگذاری بخش‌های سایت انجام نشد.');
      const items: Section[] = payload.items || [];
      setSections(items);
      const nextKey = keepKey && items.some((item) => item.key === keepKey) ? keepKey : items[0]?.key || '';
      if (nextKey) {
        const selected = items.find((item) => item.key === nextKey);
        if (selected) {
          setSelectedKey(selected.key);
          setDataFa(selected.dataFa || {});
          setDataEn(selected.dataEn || {});
          setActive(selected.active);
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری بخش‌های سایت انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const loadRevisions = useCallback(async (key: string) => {
    if (!key) return;
    setLoadingRevisions(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
      const payload = await response.json();
      setRevisions((payload.item?.revisions || []) as Revision[]);
    } catch {
      setRevisions([]);
    } finally {
      setLoadingRevisions(false);
    }
  }, []);

  const selectSection = useCallback((section: Section) => {
    setSelectedKey(section.key);
    setDataFa(section.dataFa || {});
    setDataEn(section.dataEn || {});
    setActive(section.active);
    setRawMode(false);
    setRawError('');
    setNotice('');
    setError('');
    void loadRevisions(section.key);
  }, [loadRevisions]);

  useEffect(() => {
    if (selectedKey) void loadRevisions(selectedKey);
  }, [selectedKey, loadRevisions]);

  const selected = useMemo(
    () => sections.find((section) => section.key === selectedKey) || null,
    [sections, selectedKey],
  );

  const grouped = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = sections.filter((section) => {
      if (!normalizedQuery) return true;
      return `${section.labelFa} ${section.labelEn} ${section.key} ${section.groupFa}`.toLowerCase().includes(normalizedQuery);
    });
    const map = new Map<string, Section[]>();
    for (const section of filtered) {
      const page = section.page || 'other';
      const list = map.get(page) || [];
      list.push(section);
      map.set(page, list);
    }
    return Array.from(map.entries());
  }, [sections, query]);

  const enterRawMode = () => {
    setRawFa(JSON.stringify(dataFa, null, 2));
    setRawEn(JSON.stringify(dataEn, null, 2));
    setRawError('');
    setRawMode(true);
  };

  const applyRaw = () => {
    try {
      const parsedFa = JSON.parse(rawFa);
      const parsedEn = JSON.parse(rawEn);
      if (!parsedFa || typeof parsedFa !== 'object' || Array.isArray(parsedFa)) throw new Error('محتوای فارسی باید یک شیء JSON باشد.');
      if (!parsedEn || typeof parsedEn !== 'object' || Array.isArray(parsedEn)) throw new Error('محتوای انگلیسی باید یک شیء JSON باشد.');
      setDataFa(parsedFa);
      setDataEn(parsedEn);
      setRawError('');
      setRawMode(false);
      setNotice('تغییرات JSON اعمال شد؛ برای ثبت نهایی دکمه ذخیره را بزنید.');
    } catch (parseError) {
      setRawError(parseError instanceof Error ? parseError.message : 'ساختار JSON نامعتبر است.');
    }
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      let payloadFa = dataFa;
      let payloadEn = dataEn;
      if (rawMode) {
        try {
          payloadFa = JSON.parse(rawFa);
          payloadEn = JSON.parse(rawEn);
        } catch {
          throw new Error('ساختار JSON نامعتبر است. اصلاح کنید یا از حالت JSON خارج شوید.');
        }
      }
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: selected.key, dataFa: payloadFa, dataEn: payloadEn, active }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'ذخیره بخش انجام نشد.');
      setDataFa(payload.item.dataFa || {});
      setDataEn(payload.item.dataEn || {});
      setRawMode(false);
      setNotice('تغییرات این بخش ذخیره شد و در وب‌سایت اعمال می‌شود.');
      await load(selected.key);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره بخش انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    if (!selected) return;
    setDataFa(selected.dataFa || {});
    setDataEn(selected.dataEn || {});
    setActive(selected.active);
    setRawMode(false);
    setRawError('');
    setError('');
    setNotice('تغییرات ذخیره‌نشده لغو شد.');
  };

  const restoreRevision = async (revision: Revision) => {
    if (!selected) return;
    if (!window.confirm('این نسخه جایگزین محتوای فعلی شود؟')) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: selected.key,
          dataFa: revision.dataFa,
          dataEn: revision.dataEn,
          restore: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بازگردانی نسخه انجام نشد.');
      setDataFa(payload.item.dataFa || {});
      setDataEn(payload.item.dataEn || {});
      setNotice('نسخه انتخابی با موفقیت بازگردانی شد.');
      await load(selected.key);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'بازگردانی نسخه انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-gray-800 dark:text-white/90">
            <Layers size={22} className="text-brand-600 dark:text-brand-400" />
            <span>محتوای بخش‌های سایت</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            متن، تصویر، فهرست‌ها و تنظیمات هر بخش را به‌صورت فارسی و انگلیسی ویرایش کنید.
          </p>
        </div>
        <a
          href={SITE_URL || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:border-brand-500 hover:text-gray-900 dark:hover:text-white/90"
        >
          <Eye size={14} /> مشاهده وب‌سایت
        </a>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400">
          <span className="flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="بستن پیام"><X size={16} /></button>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="h-fit rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/3 p-3">
          <div className="relative mb-3">
            <Search size={15} className="pointer-events-none absolute right-3 top-2.5 text-gray-400 dark:text-slate-500" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجوی بخش..."
              className="pr-9"
            />
          </div>
          {loading ? (
            <div className="grid h-40 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-brand-600 dark:text-brand-400" /></div>
          ) : grouped.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-gray-400 dark:text-slate-500">بخشی پیدا نشد.</p>
          ) : (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pl-1">
              {grouped.map(([page, items]) => (
                <div key={page}>
                  <p className="mb-1.5 px-2 text-[11px] font-bold text-gray-400 dark:text-slate-500">{PAGE_LABELS[page] || page}</p>
                  <div className="space-y-1">
                    {items.map((section) => {
                      const isSelected = section.key === selectedKey;
                      return (
                        <button
                          key={section.key}
                          type="button"
                          onClick={() => selectSection(section)}
                          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-[13px] font-medium transition-colors ${
                            isSelected
                              ? 'border border-brand-500/30 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400'
                              : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800/60 hover:text-gray-900 dark:hover:text-white/90'
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${section.active ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                          <span className="min-w-0 flex-1 truncate" title={section.labelFa}>{section.labelFa}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <section className="min-w-0 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/3">
          {!selected ? (
            <div className="grid h-64 place-items-center text-sm text-gray-400 dark:text-slate-500">
              {loading ? <LoaderCircle className="h-6 w-6 animate-spin text-brand-600 dark:text-brand-400" /> : 'یک بخش را از فهرست انتخاب کنید.'}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 border-b border-gray-200 dark:border-gray-800 p-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-gray-800 dark:text-white/90" title={selected.labelFa}>{selected.labelFa}</h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">{selected.descriptionFa || 'محتوای این بخش را ویرایش کنید.'}</p>
                  <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-600" dir="ltr">{selected.key}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-xs text-gray-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(event) => setActive(event.target.checked)}
                      className="h-4 w-4 accent-brand-500"
                    />
                    نمایش در سایت
                  </label>
                  <Button type="button" variant="outline" size="sm" onClick={() => (rawMode ? setRawMode(false) : enterRawMode())}>
                    <Code2 size={14} /> {rawMode ? 'ویرایش فرم' : 'JSON خام'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={cancel} disabled={saving}>
                    انصراف
                  </Button>
                  <Button type="button" size="sm" onClick={() => void save()} disabled={saving}>
                    {saving ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}
                    ذخیره تغییرات
                  </Button>
                </div>
              </div>

              {selected.key === 'home.services' || selected.key === 'products.fallback' || selected.key === 'portfolio.page' || selected.key === 'testimonials.section' || selected.key === 'brands.section' || selected.key === 'blog.page' || selected.key === 'certifications.page' || selected.key === 'capabilities.page' ? (
                <div className="mx-4 mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs leading-5 text-amber-300">
                  عنوان و متن‌های این بخش از همین صفحه مدیریت می‌شوند؛ کارت‌ها و آیتم‌های تخصصی این بخش (خدمات، نمونه‌کارها، نظرات، گواهینامه‌ها، دستگاه‌ها، محصولات و مقالات) از منوی مربوط به همان بخش در پنل قابل مدیریت هستند و در سایت جایگزین می‌شوند.
                </div>
              ) : null}

              <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 px-4 pt-4">
                {(['fa', 'en'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLangTab(tab)}
                    className={`rounded-t-lg border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
                      langTab === tab
                        ? 'border-brand-500 text-gray-800 dark:text-white/90'
                        : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:text-slate-200'
                    }`}
                  >
                    {tab === 'fa' ? 'فارسی' : 'English'}
                    <span className="mr-2 text-[10px] text-gray-400 dark:text-slate-500" dir="ltr">{tab.toUpperCase()}</span>
                  </button>
                ))}
              </div>

              <div className="p-4">
                {rawMode ? (
                  <div className="space-y-4">
                    {rawError && <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-600 dark:text-red-400">{rawError}</div>}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-500 dark:text-slate-400">JSON فارسی</label>
                      <textarea
                        dir="ltr"
                        rows={14}
                        value={rawFa}
                        onChange={(event) => setRawFa(event.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 font-mono text-xs leading-5 text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-500 dark:text-slate-400">JSON انگلیسی</label>
                      <textarea
                        dir="ltr"
                        rows={14}
                        value={rawEn}
                        onChange={(event) => setRawEn(event.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 font-mono text-xs leading-5 text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
                      />
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={applyRaw}>
                      اعمال تغییرات JSON
                    </Button>
                  </div>
                ) : langTab === 'fa' ? (
                  <div dir="rtl" className="space-y-4">
                    <SectionFieldEditor value={dataFa} onChange={setDataFa} siteUrl={SITE_URL} richTextDir="rtl" />
                  </div>
                ) : (
                  <div dir="ltr" className="space-y-4 font-en">
                    <SectionFieldEditor value={dataEn} onChange={setDataEn} siteUrl={SITE_URL} richTextDir="ltr" />
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 dark:border-gray-800 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-white/90">
                    <History size={15} className="text-gray-500 dark:text-slate-400" /> تاریخچه نسخه‌ها
                  </h3>
                  {loadingRevisions ? <LoaderCircle size={14} className="animate-spin text-brand-600 dark:text-brand-400" /> : null}
                </div>
                {revisions.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-slate-500">هنوز نسخه‌ای برای این بخش ثبت نشده است.</p>
                ) : (
                  <div className="space-y-2">
                    {revisions.slice(0, 8).map((revision) => (
                      <div key={revision.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-xs text-gray-600 dark:text-slate-300">
                            {revision.action === 'SEED' ? 'نسخه اولیه سایت' : revision.action === 'RESTORE' ? 'بازگردانی' : 'ذخیره ویرایش'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-400 dark:text-slate-500">
                            {new Date(revision.createdAt).toLocaleString('fa-IR')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void restoreRevision(revision)}
                          disabled={saving}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gray-300 dark:border-gray-700 px-2 py-1 text-[11px] text-gray-600 dark:text-slate-300 hover:border-brand-500 hover:text-gray-900 dark:hover:text-white/90 disabled:opacity-50"
                        >
                          <RotateCcw size={12} /> بازگردانی
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
