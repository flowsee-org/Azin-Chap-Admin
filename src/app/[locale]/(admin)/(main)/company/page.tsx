'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, Clock3, Mail, MapPin, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH } from '@/lib/assets';
import { DAY_NAMES } from '@/lib/admin-format';
import { LoadingBlock, Notice, PageHeader } from '@/components/admin/AdminKit';
import {
  CheckboxField,
  FieldGrid,
  FormSection,
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
} from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { MediaUploadField } from '@/components/admin/MediaUploadField';

type Contact = { type: string; label: string; value: string; isPrimary: boolean; isPublic: boolean };
type Address = {
  kind: string; label: string; addressFa: string; addressEn: string; city: string; region: string;
  country: string; postalCode: string; latitude: string; longitude: string; mapUrl: string; isPublic: boolean;
};
type Hour = { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean; noteFa: string; noteEn: string };
type Metric = {
  key: string; value: string; labelFa: string; labelEn: string; suffixFa: string; suffixEn: string;
  sortOrder: number; visible: boolean;
};
type CompanyForm = {
  brandName: string; legalName: string; websiteUrl: string; foundedYear: string;
  logoId: string; logoPreview: string;
  taglineFa: string; taglineEn: string; aboutShortFa: string; aboutShortEn: string;
  aboutLongFa: string; aboutLongEn: string; missionFa: string; missionEn: string;
  visionFa: string; visionEn: string;
  contacts: Contact[]; addresses: Address[]; hours: Hour[]; metrics: Metric[];
};

const CONTACT_TYPES = [
  { value: 'phone', label: 'تلفن' },
  { value: 'mobile', label: 'موبایل' },
  { value: 'email', label: 'ایمیل' },
  { value: 'whatsapp', label: 'واتس‌اپ' },
  { value: 'social', label: 'شبکه اجتماعی' },
  { value: 'other', label: 'سایر' },
];

const ADDRESS_KINDS = [
  { value: 'office', label: 'دفتر' },
  { value: 'factory', label: 'کارخانه' },
  { value: 'warehouse', label: 'انبار' },
];

const EMPTY_CONTACT: Contact = { type: 'phone', label: '', value: '', isPrimary: false, isPublic: true };
const EMPTY_ADDRESS: Address = {
  kind: 'office', label: '', addressFa: '', addressEn: '', city: '', region: '', country: '',
  postalCode: '', latitude: '', longitude: '', mapUrl: '', isPublic: true,
};
const EMPTY_METRIC: Metric = {
  key: '', value: '', labelFa: '', labelEn: '', suffixFa: '', suffixEn: '', sortOrder: 0, visible: true,
};

function buildHours(rows: any[]): Hour[] {
  return [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const found = rows.find((item) => Number(item.dayOfWeek) === dayOfWeek) || {};
    return {
      dayOfWeek,
      opensAt: found.opensAt || '',
      closesAt: found.closesAt || '',
      isClosed: Boolean(found.isClosed),
      noteFa: found.noteFa || '',
      noteEn: found.noteEn || '',
    };
  });
}

const emptyForm = (): CompanyForm => ({
  brandName: '', legalName: '', websiteUrl: '', foundedYear: '', logoId: '', logoPreview: '',
  taglineFa: '', taglineEn: '', aboutShortFa: '', aboutShortEn: '',
  aboutLongFa: '', aboutLongEn: '', missionFa: '', missionEn: '', visionFa: '', visionEn: '',
  contacts: [], addresses: [], hours: buildHours([]), metrics: [],
});

export default function CompanyPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState<CompanyForm>(emptyForm);

  const applyCompany = useCallback((company: Record<string, any>) => {
    const fa = company.translations?.find((t: any) => t.locale === 'fa') || {};
    const en = company.translations?.find((t: any) => t.locale === 'en') || {};
    setForm({
      brandName: company.brandName || '',
      legalName: company.legalName || '',
      websiteUrl: company.websiteUrl || '',
      foundedYear: company.foundedYear ? String(company.foundedYear) : '',
      logoId: company.logoId || '',
      logoPreview: company.logo?.publicUrl || '',
      taglineFa: fa.tagline || '',
      taglineEn: en.tagline || '',
      aboutShortFa: fa.aboutShort || '',
      aboutShortEn: en.aboutShort || '',
      aboutLongFa: fa.aboutLong || '',
      aboutLongEn: en.aboutLong || '',
      missionFa: fa.mission || '',
      missionEn: en.mission || '',
      visionFa: fa.vision || '',
      visionEn: en.vision || '',
      contacts: (company.contacts || []).map((c: any) => ({
        type: c.type || 'phone',
        label: c.label || '',
        value: c.value || '',
        isPrimary: Boolean(c.isPrimary),
        isPublic: c.isPublic !== false,
      })),
      addresses: (company.addresses || []).map((a: any) => ({
        kind: a.kind || 'office',
        label: a.label || '',
        addressFa: a.addressFa || '',
        addressEn: a.addressEn || '',
        city: a.city || '',
        region: a.region || '',
        country: a.country || '',
        postalCode: a.postalCode || '',
        latitude: a.latitude != null ? String(a.latitude) : '',
        longitude: a.longitude != null ? String(a.longitude) : '',
        mapUrl: a.mapUrl || '',
        isPublic: a.isPublic !== false,
      })),
      hours: buildHours(company.hours || []),
      metrics: (company.metrics || []).map((m: any, index: number) => ({
        key: m.key || '',
        value: m.value != null ? String(m.value) : '',
        labelFa: m.labelFa || '',
        labelEn: m.labelEn || '',
        suffixFa: m.suffixFa || '',
        suffixEn: m.suffixEn || '',
        sortOrder: Number(m.sortOrder) || index,
        visible: m.visible !== false,
      })),
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/company`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'بارگذاری اطلاعات شرکت انجام نشد.');
      applyCompany(data.item || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری اطلاعات شرکت انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, [applyCompany]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!form.brandName.trim()) { setError('نام برند الزامی است.'); return; }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        foundedYear: form.foundedYear ? Number(form.foundedYear) : null,
        contacts: form.contacts,
        addresses: form.addresses,
        hours: form.hours,
        metrics: form.metrics.map((m, index) => ({ ...m, sortOrder: index, value: m.value ? Number(m.value) : 0 })),
      };
      delete (payload as Record<string, unknown>).logoPreview;
      const res = await fetch(`${BASE_PATH}/api/admin/company`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'ذخیره اطلاعات شرکت انجام نشد.');
      applyCompany(data.item || {});
      setNotice('اطلاعات شرکت ذخیره شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره اطلاعات شرکت انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const updateList = <K extends 'contacts' | 'addresses' | 'metrics'>(key: K, index: number, patch: Record<string, unknown>) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  };

  const updateHour = (dayOfWeek: number, patch: Partial<Hour>) => {
    setForm((prev) => ({
      ...prev,
      hours: prev.hours.map((row) => (row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row)),
    }));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="اطلاعات شرکت"
          description="برند، درباره شرکت، تماس‌ها، آدرس‌ها، ساعات کاری و شاخص‌های کلیدی را مدیریت کنید."
          icon={<Building2 className="size-6" />}
        />
        <Card><LoadingBlock label="در حال بارگذاری اطلاعات شرکت…" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="اطلاعات شرکت"
        description="برند، درباره شرکت، تماس‌ها، آدرس‌ها، ساعات کاری و شاخص‌های کلیدی را مدیریت کنید."
        icon={<Building2 className="size-6" />}
        actions={
          <>
            <Button type="button" variant="outline" disabled={saving} onClick={() => { void load(); setNotice(''); }}>
              <RotateCcw /> بازنشانی از سرور
            </Button>
            <Button type="button" disabled={saving} onClick={() => void save()}>
              <Save /> {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
            </Button>
          </>
        }
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <form onSubmit={(event) => void save(event)} className="space-y-5">
        <Tabs defaultValue="brand" className="w-full">
          <Card className="p-4 sm:p-5">
            <TabsList variant="line" className="flex-wrap">
              <TabsTrigger value="brand">برند و معرفی</TabsTrigger>
              <TabsTrigger value="contact">راه‌های تماس و آدرس‌ها</TabsTrigger>
              <TabsTrigger value="hours">ساعات کاری</TabsTrigger>
              <TabsTrigger value="metrics">شاخص‌های کلیدی</TabsTrigger>
            </TabsList>
          </Card>

          <TabsContent value="brand" className="mt-5 space-y-5">
            <Card className="p-5">
              <FormSection title="اطلاعات پایه برند" description="نام برند، نام قانونی، وب‌سایت، سال تأسیس و لوگو در سراسر سایت استفاده می‌شود.">
                <FieldGrid cols={2}>
                  <TextField label="نام برند" required value={form.brandName} onChange={(value) => setForm({ ...form, brandName: value })} />
                  <TextField label="نام قانونی" value={form.legalName} onChange={(value) => setForm({ ...form, legalName: value })} />
                  <TextField label="وب‌سایت" dir="ltr" type="url" value={form.websiteUrl} onChange={(value) => setForm({ ...form, websiteUrl: value })} placeholder="https://azinchap.ir" />
                  <TextField label="سال تأسیس" type="number" min={1900} max={2100} dir="ltr" value={form.foundedYear} onChange={(value) => setForm({ ...form, foundedYear: value })} />
                </FieldGrid>
                <div className="max-w-md">
                  <MediaUploadField
                    label="لوگوی شرکت"
                    mediaId={form.logoId}
                    previewUrl={form.logoPreview}
                    onChange={({ id, url }) => setForm({ ...form, logoId: id, logoPreview: url })}
                    hint="PNG یا WebP با پس‌زمینه شفاف"
                  />
                </div>
              </FormSection>
            </Card>

            <Card className="p-5">
              <FormSection title="معرفی شرکت" description="زیرعنوان، متن کوتاه و کامل درباره شرکت، ماموریت و چشم‌انداز را به دو زبان وارد کنید.">
                <FieldGrid cols={2}>
                  <TextField label="زیرعنوان (فارسی)" value={form.taglineFa} onChange={(value) => setForm({ ...form, taglineFa: value })} />
                  <TextField label="Tagline (English)" dir="ltr" value={form.taglineEn} onChange={(value) => setForm({ ...form, taglineEn: value })} />
                </FieldGrid>
                <FieldGrid cols={2}>
                  <RichTextEditor label="درباره شرکت — کوتاه (فارسی)" value={form.aboutShortFa} onChange={(value) => setForm({ ...form, aboutShortFa: value })} />
                  <RichTextEditor label="About — short (English)" dir="ltr" value={form.aboutShortEn} onChange={(value) => setForm({ ...form, aboutShortEn: value })} />
                </FieldGrid>
                <FieldGrid cols={2}>
                  <RichTextEditor label="درباره شرکت — کامل (فارسی)" value={form.aboutLongFa} onChange={(value) => setForm({ ...form, aboutLongFa: value })} />
                  <RichTextEditor label="About — full (English)" dir="ltr" value={form.aboutLongEn} onChange={(value) => setForm({ ...form, aboutLongEn: value })} />
                </FieldGrid>
                <FieldGrid cols={2}>
                  <RichTextEditor label="ماموریت (فارسی)" value={form.missionFa} onChange={(value) => setForm({ ...form, missionFa: value })} />
                  <RichTextEditor label="Mission (English)" dir="ltr" value={form.missionEn} onChange={(value) => setForm({ ...form, missionEn: value })} />
                </FieldGrid>
                <FieldGrid cols={2}>
                  <RichTextEditor label="چشم‌انداز (فارسی)" value={form.visionFa} onChange={(value) => setForm({ ...form, visionFa: value })} />
                  <RichTextEditor label="Vision (English)" dir="ltr" value={form.visionEn} onChange={(value) => setForm({ ...form, visionEn: value })} />
                </FieldGrid>
              </FormSection>
            </Card>
          </TabsContent>

          <TabsContent value="contact" className="mt-5 space-y-5">
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                    <Mail className="size-4 text-brand-500" /> راه‌های تماس
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">تلفن‌ها، ایمیل‌ها و شبکه‌های اجتماعی که در وب‌سایت نمایش داده می‌شوند.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, contacts: [...form.contacts, { ...EMPTY_CONTACT }] })}>
                  <Plus /> افزودن تماس
                </Button>
              </div>
              {form.contacts.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">هنوز راه تماسی ثبت نشده است.</p>
              ) : (
                <div className="space-y-3">
                  {form.contacts.map((contact, index) => (
                    <div key={index} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <SelectField label="نوع" value={contact.type} onChange={(value) => updateList('contacts', index, { type: value })} options={CONTACT_TYPES} />
                        <TextField label="عنوان" value={contact.label} onChange={(value) => updateList('contacts', index, { label: value })} placeholder="مثلاً تلفن دفتر" />
                        <TextField label="مقدار" dir="ltr" value={contact.value} onChange={(value) => updateList('contacts', index, { value: value })} placeholder="۰۲۱-…" />
                        <div className="flex items-end justify-end">
                          <Button type="button" variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => setForm({ ...form, contacts: form.contacts.filter((_, i) => i !== index) })}>
                            <Trash2 /> حذف
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <CheckboxField label="تماس اصلی" checked={contact.isPrimary} onChange={(checked) => updateList('contacts', index, { isPrimary: checked })} />
                        <CheckboxField label="نمایش عمومی در وب‌سایت" checked={contact.isPublic} onChange={(checked) => updateList('contacts', index, { isPublic: checked })} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-white/90">
                    <MapPin className="size-4 text-brand-500" /> آدرس‌ها
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">نشانی دفتر، کارخانه یا انبار به همراه مختصات و لینک نقشه.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, addresses: [...form.addresses, { ...EMPTY_ADDRESS }] })}>
                  <Plus /> افزودن آدرس
                </Button>
              </div>
              {form.addresses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">هنوز آدرسی ثبت نشده است.</p>
              ) : (
                <div className="space-y-3">
                  {form.addresses.map((address, index) => (
                    <div key={index} className="space-y-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">آدرس {index + 1}</span>
                        <Button type="button" variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => setForm({ ...form, addresses: form.addresses.filter((_, i) => i !== index) })}>
                          <Trash2 /> حذف
                        </Button>
                      </div>
                      <FieldGrid cols={3}>
                        <SelectField label="نوع مکان" value={address.kind} onChange={(value) => updateList('addresses', index, { kind: value })} options={ADDRESS_KINDS} />
                        <TextField label="عنوان" value={address.label} onChange={(value) => updateList('addresses', index, { label: value })} placeholder="مثلاً دفتر مرکزی" />
                        <TextField label="شهر" value={address.city} onChange={(value) => updateList('addresses', index, { city: value })} />
                      </FieldGrid>
                      <FieldGrid cols={2}>
                        <TextAreaField label="آدرس (فارسی)" rows={2} value={address.addressFa} onChange={(value) => updateList('addresses', index, { addressFa: value })} />
                        <TextAreaField label="Address (English)" dir="ltr" rows={2} value={address.addressEn} onChange={(value) => updateList('addresses', index, { addressEn: value })} />
                      </FieldGrid>
                      <FieldGrid cols={4}>
                        <TextField label="استان / منطقه" value={address.region} onChange={(value) => updateList('addresses', index, { region: value })} />
                        <TextField label="کشور" value={address.country} onChange={(value) => updateList('addresses', index, { country: value })} />
                        <TextField label="کد پستی" dir="ltr" value={address.postalCode} onChange={(value) => updateList('addresses', index, { postalCode: value })} />
                        <TextField label="لینک نقشه" dir="ltr" value={address.mapUrl} onChange={(value) => updateList('addresses', index, { mapUrl: value })} placeholder="https://maps..." />
                      </FieldGrid>
                      <FieldGrid cols={3}>
                        <TextField label="عرض جغرافیایی" dir="ltr" value={address.latitude} onChange={(value) => updateList('addresses', index, { latitude: value })} />
                        <TextField label="طول جغرافیایی" dir="ltr" value={address.longitude} onChange={(value) => updateList('addresses', index, { longitude: value })} />
                        <CheckboxField label="نمایش عمومی در وب‌سایت" checked={address.isPublic} onChange={(checked) => updateList('addresses', index, { isPublic: checked })} />
                      </FieldGrid>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="hours" className="mt-5">
            <Card className="p-5">
              <FormSection title="ساعات کاری هفته" description="برای هر روز ساعت بازگشایی و بسته‌شدن را وارد کنید یا آن را تعطیل علامت بزنید.">
                <div className="space-y-3">
                  {form.hours.map((hour) => (
                    <div key={hour.dayOfWeek} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="flex h-10 items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                          <Clock3 className="size-4 text-gray-400" /> {DAY_NAMES[hour.dayOfWeek]}
                        </div>
                        <TextField label="ساعت شروع" type="time" dir="ltr" disabled={hour.isClosed} value={hour.opensAt} onChange={(value) => updateHour(hour.dayOfWeek, { opensAt: value })} />
                        <TextField label="ساعت پایان" type="time" dir="ltr" disabled={hour.isClosed} value={hour.closesAt} onChange={(value) => updateHour(hour.dayOfWeek, { closesAt: value })} />
                        <SwitchField label="تعطیل" checked={hour.isClosed} onChange={(checked) => updateHour(hour.dayOfWeek, { isClosed: checked })} />
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <TextField label="یادداشت (فارسی)" value={hour.noteFa} onChange={(value) => updateHour(hour.dayOfWeek, { noteFa: value })} />
                        <TextField label="Note (English)" dir="ltr" value={hour.noteEn} onChange={(value) => updateHour(hour.dayOfWeek, { noteEn: value })} />
                      </div>
                    </div>
                  ))}
                </div>
              </FormSection>
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="mt-5">
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">شاخص‌های کلیدی</h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">اعداد و آمار نمایشی شرکت مانند سال‌های تجربه، تعداد پروژه‌ها و ظرفیت تولید.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, metrics: [...form.metrics, { ...EMPTY_METRIC, sortOrder: form.metrics.length }] })}>
                  <Plus /> افزودن شاخص
                </Button>
              </div>
              {form.metrics.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">هنوز شاخصی ثبت نشده است.</p>
              ) : (
                <div className="space-y-3">
                  {form.metrics.map((metric, index) => (
                    <div key={index} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">شاخص {index + 1}</span>
                        <Button type="button" variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => setForm({ ...form, metrics: form.metrics.filter((_, i) => i !== index) })}>
                          <Trash2 /> حذف
                        </Button>
                      </div>
                      <FieldGrid cols={4}>
                        <TextField label="کلید" dir="ltr" value={metric.key} onChange={(value) => updateList('metrics', index, { key: value })} placeholder="years-experience" />
                        <TextField label="مقدار" type="number" dir="ltr" value={metric.value} onChange={(value) => updateList('metrics', index, { value: value })} />
                        <TextField label="عنوان (فارسی)" value={metric.labelFa} onChange={(value) => updateList('metrics', index, { labelFa: value })} />
                        <TextField label="Label (English)" dir="ltr" value={metric.labelEn} onChange={(value) => updateList('metrics', index, { labelEn: value })} />
                        <TextField label="پسوند (فارسی)" value={metric.suffixFa} onChange={(value) => updateList('metrics', index, { suffixFa: value })} placeholder="مثلاً +" />
                        <TextField label="Suffix (English)" dir="ltr" value={metric.suffixEn} onChange={(value) => updateList('metrics', index, { suffixEn: value })} />
                        <div className="sm:col-span-2">
                          <SwitchField label="نمایش در وب‌سایت" checked={metric.visible} onChange={(checked) => updateList('metrics', index, { visible: checked })} />
                        </div>
                      </FieldGrid>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={saving}>
            <Save /> {saving ? 'در حال ذخیره…' : 'ذخیره تمام تغییرات'}
          </Button>
          <Button type="button" variant="outline" disabled={saving} onClick={() => { void load(); setNotice(''); }}>
            <RotateCcw /> بازنشانی از سرور
          </Button>
        </div>
      </form>
    </div>
  );
}
