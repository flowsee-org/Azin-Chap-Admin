'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Code2,
  Eye,
  History,
  LoaderCircle,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH } from '@/lib/assets';
import { formatDateTimeFa } from '@/lib/admin-format';
import { SECTION_FORM_CONFIGS } from '@/lib/content-section-forms';
import { getContentPage, getSectionDef } from '@/lib/sections-registry';
import { sectionIcon } from '@/lib/section-icons';
import { ContentSectionFields } from '@/components/admin/ContentSectionFields';
import { SectionFieldEditor } from '@/components/admin/SectionFieldEditor';
import { ConfirmDialog, EmptyBlock, LoadingBlock, Notice, PageHeader } from '@/components/admin/AdminKit';
import { useContentDirty } from '@/components/admin/ContentDirtyContext';
import { FormSection, SwitchField, TextAreaField } from '@/components/admin/FormFields';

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

type EditorTab = 'fa' | 'en' | 'json';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://azin-chap-newui.vercel.app';

const HINT_KEYS = new Set([
  'home.services',
  'products.fallback',
  'portfolio.page',
  'blog.page',
  'certifications.page',
  'capabilities.page',
  'home.timeline',
]);

export function ContentPageEditor({ page, slug }: { page: string; slug: string }) {
  const pageDef = getContentPage(page);
  const def = getSectionDef(page, slug);
  const SectionIcon = sectionIcon(def?.icon);
  const { setDirty } = useContentDirty();
  const [section, setSection] = useState<Section | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<EditorTab>('fa');
  const [dataFa, setDataFa] = useState<Record<string, unknown>>({});
  const [dataEn, setDataEn] = useState<Record<string, unknown>>({});
  const [active, setActive] = useState(true);
  const [rawFa, setRawFa] = useState('');
  const [rawEn, setRawEn] = useState('');
  const [rawError, setRawError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Revision | null>(null);

  const applySection = useCallback((next: Section) => {
    setSection(next);
    setDataFa(next.dataFa || {});
    setDataEn(next.dataEn || {});
    setActive(next.active);
    setTab('fa');
    setRawError('');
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

  const changeTab = (value: EditorTab) => {
    if (value === 'json') {
      setRawFa(JSON.stringify(dataFa, null, 2));
      setRawEn(JSON.stringify(dataEn, null, 2));
      setRawError('');
    }
    setTab(value);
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
      setTab('fa');
      setNotice('تغییرات JSON اعمال شد؛ برای ثبت نهایی دکمه ذخیره را بزنید.');
    } catch (parseError) {
      setRawError(
        parseError instanceof SyntaxError
          ? 'ساختار JSON نامعتبر است. ویرایش را بررسی و دوباره تلاش کنید.'
          : parseError instanceof Error
            ? parseError.message
            : 'ساختار JSON نامعتبر است.',
      );
    }
  };

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!section) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      let payloadFa = dataFa;
      let payloadEn = dataEn;
      if (tab === 'json') {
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
        body: JSON.stringify({ key: section.key, dataFa: payloadFa, dataEn: payloadEn, active }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || 'ذخیره محتوا انجام نشد.');
      const updated = payload.item as Section;
      setSection((current) => (current ? { ...current, ...updated, revisions: undefined } : current));
      setDataFa(updated.dataFa || {});
      setDataEn(updated.dataEn || {});
      setActive(updated.active);
      if (tab === 'json') setTab('fa');
      setNotice('تغییرات این بخش ذخیره شد و در وب‌سایت عمومی اعمال می‌شود.');
      void loadRevisions(section.key);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره محتوا انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const resetFromServer = () => {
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
      setTab('fa');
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

  const headerActions = (
    <>
      {isDirty ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
          <span className="size-2 rounded-full bg-amber-500" />
          تغییرات ذخیره‌نشده
        </span>
      ) : null}
      <Button
        type="button"
        variant="outline"
        onClick={() => window.open(SITE_URL, '_blank', 'noopener,noreferrer')}
      >
        <Eye /> مشاهده وب‌سایت
      </Button>
      <Button type="button" variant="outline" disabled={saving || loading} onClick={resetFromServer}>
        <RotateCcw /> بازنشانی از سرور
      </Button>
      <Button type="button" disabled={saving || loading || !section} onClick={() => void save()}>
        <Save /> {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
      </Button>
    </>
  );

  const formConfig = SECTION_FORM_CONFIGS[def.key];
  const hasContent = Boolean(section) && !loading;
  const visibilityCard = section ? (
    <Card className="p-5">
      <FormSection title="تنظیمات نمایش" description="مشخص کنید این بخش در وب‌سایت عمومی نمایش داده شود یا خیر.">
        <SwitchField
          label="نمایش این بخش در وب‌سایت"
          description="با غیرفعال کردن، این بخش در وب‌سایت عمومی نمایش داده نمی‌شود."
          checked={active}
          onChange={setActive}
        />
        {HINT_KEYS.has(section.key) ? (
          <Alert variant="warning">
            <AlertDescription className="text-xs leading-6">
              عنوان و متن‌های این بخش از همین صفحه مدیریت می‌شوند؛ کارت‌ها و آیتم‌های تخصصی (خدمات، نمونه‌کارها، گواهینامه‌ها، دستگاه‌ها، محصولات و مقالات) از منوی مربوط به همان بخش قابل مدیریت هستند.
            </AlertDescription>
          </Alert>
        ) : null}
      </FormSection>
    </Card>
  ) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={def.labelFa}
        description={def.descriptionFa}
        icon={<SectionIcon className="size-6" />}
        actions={headerActions}
      />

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
              <Button type="button" variant="outline" size="sm" onClick={resetFromServer}>
                <RotateCcw /> تلاش مجدد
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <form onSubmit={(event) => void save(event)} className="space-y-5">
            <Tabs value={tab} onValueChange={(value) => changeTab(value as EditorTab)} className="w-full">
              <Card className="p-4 sm:p-5">
                <TabsList variant="line" className="flex-wrap">
                  <TabsTrigger value="fa">نسخه فارسی</TabsTrigger>
                  <TabsTrigger value="en">نسخه انگلیسی</TabsTrigger>
                  <TabsTrigger value="json">
                    <Code2 className="size-4" /> ویرایش JSON
                  </TabsTrigger>
                </TabsList>
              </Card>

              <div className="mt-5 space-y-5">
                {visibilityCard}

                <TabsContent value="fa" className="space-y-5">
                  {formConfig && formConfig.length > 0 ? (
                    <ContentSectionFields sections={formConfig} value={dataFa} onChange={setDataFa} lang="fa" />
                  ) : (
                    <Card className="p-5">
                      <SectionFieldEditor value={dataFa} onChange={setDataFa} siteUrl={SITE_URL} richTextDir="rtl" />
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="en" dir="ltr" className="space-y-5 font-en">
                  {formConfig && formConfig.length > 0 ? (
                    <ContentSectionFields sections={formConfig} value={dataEn} onChange={setDataEn} lang="en" />
                  ) : (
                    <Card className="p-5">
                      <SectionFieldEditor value={dataEn} onChange={setDataEn} siteUrl={SITE_URL} richTextDir="ltr" />
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="json" className="space-y-5">
                  <Card className="p-5">
                    <FormSection title="ویرایش JSON" description="ساختار خام محتوای این بخش را می‌توانید مستقیماً ویرایش کنید؛ پس از اعمال، برای ثبت نهایی دکمه ذخیره را بزنید.">
                      {rawError ? <Notice type="error">{rawError}</Notice> : null}
                      <TextAreaField
                        label="JSON فارسی"
                        dir="ltr"
                        rows={14}
                        className="font-mono"
                        value={rawFa}
                        onChange={setRawFa}
                      />
                      <TextAreaField
                        label="JSON انگلیسی"
                        dir="ltr"
                        rows={14}
                        className="font-mono"
                        value={rawEn}
                        onChange={setRawEn}
                      />
                      <Button type="button" variant="outline" size="sm" onClick={applyRaw}>
                        اعمال تغییرات JSON
                      </Button>
                    </FormSection>
                  </Card>
                </TabsContent>
              </div>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={saving}>
                <Save /> {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
              </Button>
              <Button type="button" variant="outline" disabled={saving || loading} onClick={resetFromServer}>
                <RotateCcw /> بازنشانی از سرور
              </Button>
            </div>
          </form>

          <Card className="p-5">
            <FormSection
              title="تاریخچه نسخه‌ها"
              description="نسخه‌های قبلی این بخش ذخیره می‌شوند و در صورت نیاز می‌توانید آن‌ها را بازگردانی کنید."
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                  <History className="size-4 text-gray-500" /> نسخه‌های ثبت‌شده
                </h3>
                {loadingRevisions ? <LoaderCircle className="size-4 animate-spin text-brand-500" /> : null}
              </div>
              {revisions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  هنوز نسخه‌ای برای این بخش ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-2">
                  {revisions.slice(0, 8).map((revision) => (
                    <div key={revision.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 px-3 py-2.5 dark:border-gray-800">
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
            </FormSection>
          </Card>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        onOpenChange={(open) => { if (!open) setPendingRestore(null); }}
        title="بازگردانی این نسخه؟"
        description="محتوای فعلی این بخش با نسخه انتخابی جایگزین می‌شود. نسخه فعلی در تاریخچه باقی می‌ماند."
        confirmLabel="بازگردانی"
        loading={saving}
        onConfirm={restoreRevision}
      />
    </div>
  );
}
