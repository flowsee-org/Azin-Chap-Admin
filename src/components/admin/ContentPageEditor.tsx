'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Eye,
  Factory,
  Globe,
  History,
  Home,
  LoaderCircle,
  Newspaper,
  Package,
  Phone,
  RotateCcw,
  Save,
  type LucideIcon,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { BASE_PATH } from '@/lib/assets';
import { formatDateTimeFa } from '@/lib/admin-format';
import { CONTENT_PAGES, SECTION_DEF_MAP } from '@/lib/sections-registry';
import { SectionFieldEditor } from '@/components/admin/SectionFieldEditor';
import { ConfirmDialog, Notice, PageHeader } from '@/components/admin/AdminKit';
import { useContentDirty } from '@/components/admin/ContentDirtyContext';
import { SwitchField } from '@/components/admin/FormFields';
import { cn } from '@/utils';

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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://azin-chap-newui.vercel.app';

const PAGE_ICONS: Record<string, LucideIcon> = {
  global: Globe,
  home: Home,
  about: Building2,
  products: Package,
  portfolio: Briefcase,
  blog: Newspaper,
  certifications: Award,
  capabilities: Factory,
  contact: Phone,
};

export function ContentPageEditor({ page }: { page: string }) {
  const pageDef = CONTENT_PAGES.find((item) => item.page === page);
  const PageIcon = PAGE_ICONS[page] ?? Globe;
  const { setDirty } = useContentDirty();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState('');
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
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Revision | null>(null);
  const [pendingSection, setPendingSection] = useState<Section | null>(null);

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

  const applySection = useCallback((section: Section) => {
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

  const load = useCallback(async (keepKey?: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections?page=${encodeURIComponent(page)}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بارگذاری محتوای صفحه انجام نشد.');
      const items: Section[] = payload.items || [];
      setSections(items);
      const next = (keepKey && items.find((item) => item.key === keepKey)) || items[0];
      if (next) applySection(next);
      else {
        setSelectedKey('');
        setDataFa({});
        setDataEn({});
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری محتوای صفحه انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, [applySection, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(
    () => sections.find((section) => section.key === selectedKey) || null,
    [sections, selectedKey],
  );

  const isDirty = useMemo(() => {
    if (!selected) return false;
    return (
      active !== selected.active ||
      JSON.stringify(dataFa) !== JSON.stringify(selected.dataFa || {}) ||
      JSON.stringify(dataEn) !== JSON.stringify(selected.dataEn || {})
    );
  }, [selected, active, dataFa, dataEn]);

  useEffect(() => {
    setDirty(isDirty);
  }, [isDirty, setDirty]);

  useEffect(() => () => setDirty(false), [setDirty]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const requestApplySection = (section: Section) => {
    if (section.key === selectedKey) return;
    if (isDirty) {
      setPendingSection(section);
      return;
    }
    applySection(section);
  };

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
      if (!response.ok) throw new Error(payload?.error || 'ذخیره محتوا انجام نشد.');
      setDataFa(payload.item.dataFa || {});
      setDataEn(payload.item.dataEn || {});
      setRawMode(false);
      setNotice('تغییرات این بخش ذخیره شد و در وب‌سایت عمومی اعمال می‌شود.');
      await load(selected.key);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره محتوا انجام نشد.');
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

  const restoreRevision = async () => {
    if (!selected || !pendingRestore) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: selected.key,
          dataFa: pendingRestore.dataFa,
          dataEn: pendingRestore.dataEn,
          restore: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بازگردانی نسخه انجام نشد.');
      setDataFa(payload.item.dataFa || {});
      setDataEn(payload.item.dataEn || {});
      setPendingRestore(null);
      setNotice('نسخه انتخابی با موفقیت بازگردانی شد.');
      await load(selected.key);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'بازگردانی نسخه انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (!pageDef) {
    return (
      <Notice type="error" title="صفحه محتوایی پیدا نشد.">
        آدرس انتخابی معتبر نیست. از منوی «محتوای سایت» یکی از صفحه‌ها را انتخاب کنید.
      </Notice>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageDef.titleFa}
        description={pageDef.descriptionFa}
        icon={<PageIcon className="size-6" />}
        actions={
          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
          >
            <Eye className="size-4" /> مشاهده وب‌سایت
          </a>
        }
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-fit gap-3 p-4">
          <p className="px-1 text-xs font-semibold text-gray-500 dark:text-gray-400">بخش‌های این صفحه</p>
          {loading ? (
            <div className="grid h-32 place-items-center">
              <LoaderCircle className="size-6 animate-spin text-brand-500" />
            </div>
          ) : sections.length === 0 ? (
            <p className="px-1 py-4 text-xs leading-6 text-gray-500 dark:text-gray-400">
              برای این صفحه بخشی تعریف نشده است.
            </p>
          ) : (
            <div className="space-y-1">
              {sections.map((section) => {
                const isSelected = section.key === selectedKey;
                return (
                  <button
                    key={section.key}
                    type="button"
                    onClick={() => requestApplySection(section)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-start text-[13px] font-medium transition-colors',
                      isSelected
                        ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white',
                    )}
                  >
                    <span className={cn('size-1.5 shrink-0 rounded-full', section.active ? 'bg-green-500' : 'bg-gray-400')} />
                    <span className="min-w-0 flex-1 truncate" title={section.labelFa}>{section.labelFa}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="min-w-0 gap-0 p-0 sm:p-0!">
          {!selected ? (
            <div className="grid h-64 place-items-center text-sm text-gray-500 dark:text-gray-400">
              {loading ? <LoaderCircle className="size-7 animate-spin text-brand-500" /> : 'بخشی برای ویرایش انتخاب کنید.'}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4 border-b border-gray-200 p-5 xl:flex-row xl:items-start xl:justify-between dark:border-gray-800">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">{selected.labelFa}</h2>
                  <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                    {selected.descriptionFa || SECTION_DEF_MAP[selected.key]?.descriptionFa || 'محتوای این بخش را ویرایش کنید.'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge color="gray" size="sm">
                      {selected.groupFa || SECTION_DEF_MAP[selected.key]?.groupFa}
                    </Badge>
                    <span className="text-[11px] text-gray-400" dir="ltr">{selected.key}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isDirty ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                      <span className="size-2 rounded-full bg-amber-500" />
                      تغییرات ذخیره‌نشده
                    </span>
                  ) : null}
                  <Button type="button" variant="outline" size="sm" onClick={() => (rawMode ? setRawMode(false) : enterRawMode())}>
                    <Code2 /> {rawMode ? 'ویرایش فرم' : 'ویرایش JSON'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={cancel} disabled={saving}>
                    انصراف
                  </Button>
                  <Button type="button" size="sm" onClick={() => void save()} disabled={saving}>
                    {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
                    ذخیره تغییرات
                  </Button>
                </div>
              </div>

              <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                <SwitchField
                  label="نمایش این بخش در وب‌سایت"
                  description="با غیرفعال کردن، این بخش در وب‌سایت عمومی نمایش داده نمی‌شود."
                  checked={active}
                  onChange={setActive}
                />
                {selected.key === 'home.services' ||
                selected.key === 'products.fallback' ||
                selected.key === 'portfolio.page' ||
                selected.key === 'testimonials.section' ||
                selected.key === 'brands.section' ||
                selected.key === 'blog.page' ||
                selected.key === 'certifications.page' ||
                selected.key === 'capabilities.page' ? (
                  <Alert variant="warning" className="mt-3">
                    <AlertDescription className="text-xs leading-6">
                      عنوان و متن‌های این بخش از همین صفحه مدیریت می‌شوند؛ کارت‌ها و آیتم‌های تخصصی (خدمات، نمونه‌کارها، نظرات، گواهینامه‌ها، دستگاه‌ها، محصولات و مقالات) از منوی مربوط به همان بخش قابل مدیریت هستند.
                    </AlertDescription>
                  </Alert>
                ) : null}
              </div>

              <div className="p-5">
                {rawMode ? (
                  <div className="space-y-4">
                    {rawError ? <Notice type="error">{rawError}</Notice> : null}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">JSON فارسی</label>
                      <Textarea
                        dir="ltr"
                        rows={14}
                        value={rawFa}
                        onChange={(event) => setRawFa(event.target.value)}
                        className="font-mono text-xs leading-5"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">JSON انگلیسی</label>
                      <Textarea
                        dir="ltr"
                        rows={14}
                        value={rawEn}
                        onChange={(event) => setRawEn(event.target.value)}
                        className="font-mono text-xs leading-5"
                      />
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={applyRaw}>
                      اعمال تغییرات JSON
                    </Button>
                  </div>
                ) : (
                  <Tabs value={langTab} onValueChange={(value) => setLangTab(value as 'fa' | 'en')}>
                    <TabsList variant="line">
                      <TabsTrigger value="fa">نسخه فارسی</TabsTrigger>
                      <TabsTrigger value="en">English version</TabsTrigger>
                    </TabsList>
                    <TabsContent value="fa" dir="rtl" className="flex flex-col gap-4 pt-2">
                      {langTab === 'fa' ? (
                        <SectionFieldEditor value={dataFa} onChange={setDataFa} siteUrl={SITE_URL} richTextDir="rtl" />
                      ) : null}
                    </TabsContent>
                    <TabsContent value="en" dir="ltr" className="flex flex-col gap-4 pt-2 font-en">
                      {langTab === 'en' ? (
                        <SectionFieldEditor value={dataEn} onChange={setDataEn} siteUrl={SITE_URL} richTextDir="ltr" />
                      ) : null}
                    </TabsContent>
                  </Tabs>
                )}
              </div>

              <div className="border-t border-gray-200 p-5 dark:border-gray-800">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                    <History className="size-4 text-gray-500" /> تاریخچه نسخه‌ها
                  </h3>
                  {loadingRevisions ? <LoaderCircle className="size-4 animate-spin text-brand-500" /> : null}
                </div>
                {revisions.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">هنوز نسخه‌ای برای این بخش ثبت نشده است.</p>
                ) : (
                  <div className="space-y-2">
                    {revisions.slice(0, 8).map((revision) => (
                      <div key={revision.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2.5 dark:border-gray-800">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
                            {revision.action === 'SEED' ? 'نسخه اولیه سایت' : revision.action === 'RESTORE' ? 'بازگردانی نسخه' : 'ذخیره ویرایش'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-400">{formatDateTimeFa(revision.createdAt)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => setPendingRestore(revision)}
                          disabled={saving}
                        >
                          <RotateCcw /> بازگردانی
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(pendingSection)}
        onOpenChange={(open) => { if (!open) setPendingSection(null); }}
        title="تغییرات ذخیره‌نشده از دست می‌رود؟"
        description={pendingSection ? `بخش «${pendingSection.labelFa}» را باز کنید؟ تغییرات فعلی این بخش ذخیره نشده و از بین می‌رود.` : undefined}
        confirmLabel="ادامه"
        onConfirm={() => {
          if (!pendingSection) return;
          const section = pendingSection;
          setPendingSection(null);
          applySection(section);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => { if (!open) setPendingRestore(null); }}
        title="بازگردانی این نسخه؟"
        description="محتوای فعلی این بخش با نسخه انتخابی جایگزین می‌شود. نسخه فعلی در تاریخچه باقی می‌ماند."
        confirmLabel="بازگردانی"
        loading={saving}
        onConfirm={restoreRevision}
      />

      {sections.length > 0 && !notice && !error ? (
        <p className="flex items-center gap-1.5 text-xs text-gray-400">
          <CheckCircle2 className="size-3.5" /> تغییرات پس از ذخیره بلافاصله در وب‌سایت عمومی نمایش داده می‌شود.
        </p>
      ) : null}
    </div>
  );
}
