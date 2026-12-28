'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  History,
  Languages,
  LoaderCircle,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { BASE_PATH } from '@/lib/assets';
import { formatDateTimeFa } from '@/lib/admin-format';
import { cn } from '@/utils';
import { SECTION_FORM_CONFIGS } from '@/lib/content-section-forms';
import { getContentPage, getSectionDef } from '@/lib/sections-registry';
import { sectionIcon } from '@/lib/section-icons';
import { ContentSectionFields } from '@/components/admin/ContentSectionFields';
import { SectionFieldEditor } from '@/components/admin/SectionFieldEditor';
import { ConfirmDialog, EmptyBlock, LoadingBlock, Notice, PageHeader } from '@/components/admin/AdminKit';
import { useContentDirty } from '@/components/admin/ContentDirtyContext';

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

/** Public-site page where this content is visible (verified against the live site nav). */
const PUBLIC_PATHS: Record<string, string> = {
  global: '/',
  home: '/',
  about: '/about',
  products: '/products',
  portfolio: '/',
  blog: '/articles',
  certifications: '/certifications',
  capabilities: '/services',
  contact: '/contact',
};

export function ContentPageEditor({ page, slug }: { page: string; slug: string }) {
  const pageDef = getContentPage(page);
  const def = getSectionDef(page, slug);
  const SectionIcon = sectionIcon(def?.icon);
  const { setDirty } = useContentDirty();
  const [section, setSection] = useState<Section | null>(null);
  const [loading, setLoading] = useState(true);
  const [enOpen, setEnOpen] = useState(false);
  const [dataFa, setDataFa] = useState<Record<string, unknown>>({});
  const [dataEn, setDataEn] = useState<Record<string, unknown>>({});
  const [active, setActive] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Revision | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const applySection = useCallback((next: Section) => {
    setSection(next);
    setDataFa(next.dataFa || {});
    setDataEn(next.dataEn || {});
    setActive(next.active);
    setEnOpen(false);
    setNotice('');
    setError('');
  }, []);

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

  const load = useCallback(async () => {
    if (!def) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setNotice('');
    setDirty(false);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections?key=${encodeURIComponent(def.key)}`, { cache: 'no-store' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بارگذاری محتوای بخش انجام نشد.');
      applySection(payload.item as Section);
      void loadRevisions(def.key);
    } catch (loadError) {
      setSection(null);
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری محتوای بخش انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, [applySection, def, loadRevisions, setDirty]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const isDirty = useMemo(() => {
    if (!section) return false;
    return (
      active !== section.active ||
      JSON.stringify(dataFa) !== JSON.stringify(section.dataFa || {}) ||
      JSON.stringify(dataEn) !== JSON.stringify(section.dataEn || {})
    );
  }, [section, active, dataFa, dataEn]);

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

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!section) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: section.key, dataFa, dataEn, active }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'ذخیره محتوا انجام نشد.');
      const updated = payload.item as Section;
      setSection((current) => (current ? { ...current, ...updated, revisions: undefined } : current));
      setDataFa(updated.dataFa || {});
      setDataEn(updated.dataEn || {});
      setActive(updated.active);
      setNotice('تغییرات ذخیره شد و در وب‌سایت دیده می‌شود. اگر راضی نبودید، از «تاریخچه نسخه‌ها» در پایین صفحه می‌توانید برگردید.');
      void loadRevisions(section.key);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره محتوا انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const requestReset = () => {
    if (isDirty) {
      setResetConfirmOpen(true);
      return;
    }
    void load();
  };

  const restoreRevision = async () => {
    if (!section || !pendingRestore) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: section.key,
          dataFa: pendingRestore.dataFa,
          dataEn: pendingRestore.dataEn,
          restore: true,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'بازگردانی نسخه انجام نشد.');
      const updated = payload.item as Section;
      setDataFa(updated.dataFa || {});
      setDataEn(updated.dataEn || {});
      setActive(updated.active);
      setEnOpen(false);
      setPendingRestore(null);
      setNotice('نسخه انتخابی با موفقیت بازگردانی شد.');
      void loadRevisions(section.key);
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'بازگردانی نسخه انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (!pageDef || !def) {
    return (
      <Notice type="error" title="بخش محتوایی پیدا نشد.">
        آدرس انتخابی معتبر نیست. از منوی «محتوای سایت» یکی از بخش‌های محتوا را انتخاب کنید.
      </Notice>
    );
  }

  const formConfig = SECTION_FORM_CONFIGS[def.key];
  const hasEnglishCopy = Boolean(
    formConfig?.some((sectionDef) =>
      sectionDef.fields.some(
        (field) => field.kind !== 'image' && field.kind !== 'images' && field.kind !== 'boolean',
      ),
    ),
  );
  const hasContent = Boolean(section) && !loading;

  return (
    <div className="space-y-6">
      <PageHeader
        title={def.labelFa}
        description={def.descriptionFa}
        icon={<SectionIcon className="size-6" />}
        actions={
          <a
            href={`${SITE_URL}${PUBLIC_PATHS[page] || '/'}`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            مشاهده در سایت <ExternalLink className="size-3.5" />
          </a>
        }
      />

      {hasContent ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-xs leading-6 text-gray-600 dark:border-gray-800 dark:bg-white/3 dark:text-gray-300">
          <span className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-bold text-white">۱</span>
            متن یا تصویر را تغییر دهید
          </span>
          <span className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-bold text-white">۲</span>
            پایین صفحه «ذخیره تغییرات» را بزنید
          </span>
          <span className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-bold text-white">۳</span>
            تغییر را در سایت ببینید
          </span>
          <span className="text-gray-400 dark:text-gray-500">نسخه قبلی خودکار ذخیره می‌شود و قابل برگشت است.</span>
        </div>
      ) : null}

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      {loading ? (
        <Card>
          <LoadingBlock label="در حال بارگذاری محتوای بخش…" />
        </Card>
      ) : !hasContent ? (
        <Card>
          <EmptyBlock
            icon={<AlertCircle className="size-6" />}
            title="محتوای این بخش در پایگاه داده پیدا نشد."
            description="ممکن است این بخش هنوز مقداردهی اولیه نشده باشد."
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
                <RotateCcw /> تلاش مجدد
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <form onSubmit={(event) => void save(event)} className="space-y-5">
            <div className="w-full space-y-5">
              <Card className="p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {hasEnglishCopy ? (
                    <p className="text-xs leading-6 text-gray-500 dark:text-gray-400">
                      زبان اصلی سایت فارسی است. متن‌های انگلیسی (اختیاری) در یک بخش جدا در پایین فرم قرار دارد.
                    </p>
                  ) : (
                    <p className="text-xs leading-6 text-gray-500 dark:text-gray-400">
                      این بخش فقط تصویر دارد و در هر دو زبان یکسان نمایش داده می‌شود.
                    </p>
                  )}
                  <label
                    htmlFor="content-active-switch"
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-600 sm:justify-start dark:border-gray-800 dark:text-gray-300"
                  >
                    <span className="leading-5">
                      <span className="block">نمایش این بخش در سایت</span>
                      <span className="block text-[11px] font-normal text-gray-400 dark:text-gray-500">
                        {active ? 'فعال — در سایت دیده می‌شود' : 'غیرفعال — از سایت مخفی می‌شود'}
                      </span>
                    </span>
                    <Switch id="content-active-switch" checked={active} onCheckedChange={setActive} />
                  </label>
                </div>
              </Card>

              <div className="space-y-5">
                {formConfig && formConfig.length > 0 ? (
                  <ContentSectionFields sections={formConfig} value={dataFa} onChange={setDataFa} lang="fa" />
                ) : (
                  <Card className="p-5">
                    <SectionFieldEditor value={dataFa} onChange={setDataFa} siteUrl={SITE_URL} richTextDir="rtl" />
                  </Card>
                )}
              </div>

              {hasEnglishCopy ? (
                <Card className="overflow-hidden p-0 sm:p-0!">
                  <button
                    type="button"
                    onClick={() => setEnOpen((open) => !open)}
                    aria-expanded={enOpen}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                      <Languages className="size-4 text-gray-500" />
                      متن‌های انگلیسی سایت (اختیاری)
                      <span className="text-[11px] font-normal text-gray-400">
                        فقط اگر نسخه انگلیسی سایت را هم تغییر می‌دهید
                      </span>
                    </span>
                    <ChevronDown
                      className={cn('size-4 text-gray-400 transition-transform', enOpen ? 'rotate-180' : '')}
                    />
                  </button>
                  {enOpen ? (
                    <div dir="ltr" className="space-y-5 border-t border-gray-200 p-5 font-en dark:border-gray-800">
                      <div
                        dir="rtl"
                        className="rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-xs leading-6 text-gray-500 dark:border-gray-800 dark:bg-white/3 dark:text-gray-400"
                      >
                        اینجا فقط متن انگلیسی سایت است. تصاویر همان تصاویر نسخه فارسی‌اند و نیازی به تغییرشان
                        نیست. اگر متن انگلیسی را تغییر نمی‌دهید، همین بخش را بسته بگذارید.
                      </div>
                      {formConfig && formConfig.length > 0 ? (
                        <ContentSectionFields sections={formConfig} value={dataEn} onChange={setDataEn} lang="en" />
                      ) : (
                        <Card className="p-5">
                          <SectionFieldEditor value={dataEn} onChange={setDataEn} siteUrl={SITE_URL} richTextDir="ltr" />
                        </Card>
                      )}
                    </div>
                  ) : null}
                </Card>
              ) : null}
            </div>

            <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white/95 px-4 py-3 shadow-theme-md backdrop-blur dark:border-gray-800 dark:bg-[#1E2635]/95">
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                {isDirty ? (
                  <>
                    <span className="size-2 rounded-full bg-amber-500" />
                    تغییرات ذخیره‌نشده دارید.
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-500" />
                    همه تغییرات ذخیره شده است.
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" disabled={saving || !isDirty} onClick={requestReset}>
                  <RotateCcw /> لغو تغییرات
                </Button>
                <Button type="submit" disabled={saving || !isDirty}>
                  <Save /> {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
                </Button>
              </div>
            </div>
          </form>

          <Card className="overflow-hidden p-0 sm:p-0!">
            <button
              type="button"
              onClick={() => setHistoryOpen((open) => !open)}
              aria-expanded={historyOpen}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                <History className="size-4 text-gray-500" />
                تاریخچه نسخه‌ها
                <span className="text-[11px] font-normal text-gray-400">برای برگرداندن نسخه قبلی</span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-white/5 dark:text-gray-400">
                  {loadingRevisions ? '…' : formatCount(revisions.length)}
                </span>
              </span>
              <ChevronDown
                className={cn('size-4 text-gray-400 transition-transform', historyOpen ? 'rotate-180' : '')}
              />
            </button>
            {historyOpen ? (
              <div className="border-t border-gray-200 p-5 dark:border-gray-800">
                <p className="mb-3 text-xs leading-6 text-gray-500 dark:text-gray-400">
                  نسخه‌های قبلی این بخش ذخیره می‌شوند و در صورت نیاز می‌توانید آن‌ها را بازگردانی کنید.
                </p>
                {loadingRevisions ? (
                  <div className="flex justify-center py-4">
                    <LoaderCircle className="size-5 animate-spin text-brand-500" />
                  </div>
                ) : revisions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
                    هنوز نسخه‌ای برای این بخش ثبت نشده است.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {revisions.slice(0, 6).map((revision) => (
                      <div
                        key={revision.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 dark:border-gray-800"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
                            {revision.action === 'SEED'
                              ? 'نسخه اولیه سایت'
                              : revision.action === 'RESTORE'
                                ? 'بازگردانی نسخه'
                                : 'ذخیره ویرایش'}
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
            ) : null}
          </Card>
        </>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={(open) => {
          if (!open) setResetConfirmOpen(false);
        }}
        title="لغو تغییرات ذخیره‌نشده؟"
        description="همه تغییراتی که در این صفحه داده‌اید و هنوز ذخیره نکرده‌اید از بین می‌رود و متن ذخیره‌شده سایت برمی‌گردد. تغییری در سایت ایجاد نمی‌شود."
        confirmLabel="لغو تغییرات"
        loading={loading}
        onConfirm={() => {
          setResetConfirmOpen(false);
          void load();
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
        title="بازگردانی این نسخه؟"
        description="محتوای فعلی این بخش با نسخه انتخابی جایگزین می‌شود. نسخه فعلی در تاریخچه باقی می‌ماند."
        confirmLabel="بازگردانی"
        loading={saving}
        onConfirm={restoreRevision}
      />
    </div>
  );
}

function formatCount(value: number): string {
  return value.toLocaleString('fa-IR');
}
