'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { PUBLISH_STATUS_LABEL, PUBLISH_STATUS_OPTIONS, getLocalized, getText, specsJsonToText } from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import {
  FieldGrid, FormSection, MultiSelectField, SelectField, SwitchField, TextAreaField, TextField, TextPairList, type TextPair,
} from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { MediaUploadField, GalleryUploadField } from '@/components/admin/MediaUploadField';

type Form = {
  titleFa: string; titleEn: string; slug: string; code: string; status: string;
  featured: boolean; sortOrder: string; iconName: string;
  coverId: string; coverPreview: string; imageIds: string[]; imagePreviews: string[];
  summaryFa: string; summaryEn: string; descriptionFa: string; descriptionEn: string;
  turnaroundTimeFa: string; turnaroundTimeEn: string; specsFa: string; specsEn: string;
  capabilities: TextPair[]; machineIds: string[];
  metaTitleFa: string; metaTitleEn: string; metaDescriptionFa: string; metaDescriptionEn: string;
};
const emptyForm = (): Form => ({
  titleFa: '', titleEn: '', slug: '', code: '', status: 'DRAFT',
  featured: false, sortOrder: '0', iconName: '',
  coverId: '', coverPreview: '', imageIds: [], imagePreviews: [],
  summaryFa: '', summaryEn: '', descriptionFa: '', descriptionEn: '',
  turnaroundTimeFa: '', turnaroundTimeEn: '', specsFa: '', specsEn: '',
  capabilities: [], machineIds: [],
  metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
});

export default function ServicesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [servicesRes, machinesRes] = await Promise.all([
        fetch(`${BASE_PATH}/api/admin/services`, { cache: 'no-store' }),
        fetch(`${BASE_PATH}/api/admin/machines`, { cache: 'no-store' }),
      ]);
      const servicesData = await servicesRes.json();
      const machinesData = await machinesRes.json();
      if (!servicesRes.ok) throw new Error(servicesData?.error || 'بارگذاری خدمات انجام نشد.');
      setItems(servicesData.items || []);
      setMachines(machinesRes.ok ? machinesData.items || [] : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری خدمات انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => items.filter((item) => !query.trim() || `${getText(item.texts, 'title', 'fa')} ${getText(item.texts, 'title', 'en')} ${item.slug || ''} ${item.code || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [items, query]);

  const machineOptions = machines.map((machine) => ({
    value: machine.id,
    label: getText(machine.texts, 'name', 'fa') || machine.slug,
    description: [machine.model, machine.code].filter(Boolean).join(' · '),
  }));

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      code: item.code || '', status: item.status || 'DRAFT', featured: Boolean(item.featured),
      sortOrder: String(item.sortOrder ?? 0), iconName: item.iconName || '',
      coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      imageIds: (item.images || []).map((image: any) => image.mediaId),
      imagePreviews: (item.images || []).map((image: any) => image.media?.publicUrl || ''),
      summaryFa: fa.summary || '', summaryEn: en.summary || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      turnaroundTimeFa: fa.turnaroundTime || '', turnaroundTimeEn: en.turnaroundTime || '',
      specsFa: specsJsonToText(fa.specs), specsEn: specsJsonToText(en.specs),
      capabilities: (item.capabilities || []).map((capability: any) => {
        const cfa = getLocalized(capability.texts, 'fa') || {};
        const cen = getLocalized(capability.texts, 'en') || {};
        return { textFa: cfa.text || '', textEn: cen.text || '' };
      }),
      machineIds: (item.machines || []).map((entry: any) => entry.machineId),
      metaTitleFa: item.seo?.metaTitleFa || '', metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '', metaDescriptionEn: item.seo?.metaDescriptionEn || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.titleFa.trim()) { setError('عنوان فارسی خدمت الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { id: editing.id } : {}),
        sortOrder: Number(form.sortOrder) || 0,
      };
      delete (payload as Record<string, unknown>).coverPreview;
      delete (payload as Record<string, unknown>).imagePreviews;
      const response = await fetch(`${BASE_PATH}/api/admin/services`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره خدمت انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات خدمت ذخیره شد.' : 'خدمت جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره خدمت انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/services`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف خدمت انجام نشد.');
      setDeleteTarget(null); setNotice('خدمت حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف خدمت انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="خدمات"
        description="خدمات چاپ و بسته‌بندی، توانمندی‌ها، دستگاه‌های مرتبط، گالری، زمان تحویل و سئوی هر خدمت را مدیریت کنید."
        icon={<Layers className="size-6" />}
        actions={<AddButton onClick={openCreate}>خدمت جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در خدمات…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری خدمات…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Layers className="size-6" />}
            title="خدمتی پیدا نشد"
            description="خدمات اصلی آذین چاپ را اضافه کنید تا در صفحه اصلی و صفحه خدمات نمایش داده شوند."
            action={<AddButton onClick={openCreate}>خدمت جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>تصویر</TableCell>
                  <TableCell isHeader className={tableHeadClass}>عنوان</TableCell>
                  <TableCell isHeader className={tableHeadClass}>کد</TableCell>
                  <TableCell isHeader className={tableHeadClass}>دستگاه‌ها</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>ترتیب</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="grid h-12 w-16 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                        {item.cover?.publicUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={resolveAssetUrl(item.cover.publicUrl)} alt={getText(item.texts, 'title', 'fa')} className="h-full w-full object-cover" />
                        ) : (
                          <Layers className="size-5 text-gray-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800 dark:text-white/90">{getText(item.texts, 'title', 'fa') || '—'}</span>
                        {item.featured ? <Badge color="primary" size="sm">ویژه</Badge> : null}
                      </div>
                      <span className="mt-0.5 block text-xs text-gray-400" dir="ltr">{item.slug}</span>
                    </TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{item.code || '—'}</TableCell>
                    <TableCell className={tableCellClass}>{(item.machines || []).length.toLocaleString('fa-IR')}</TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={item.status === 'PUBLISHED' ? 'success' : 'warning'} size="sm">{PUBLISH_STATUS_LABEL[item.status] || item.status}</Badge>
                    </TableCell>
                    <TableCell className={tableCellClass}>{item.sortOrder ?? 0}</TableCell>
                    <TableCell className={tableCellClass}>
                      <RowActions onEdit={() => openEdit(item)} onDelete={() => setDeleteTarget(item)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TableCard>

      <FormDialog
        open={open}
        onOpenChange={(next) => { if (!next) { setOpen(false); setEditing(null); } }}
        title={editing ? 'ویرایش خدمت' : 'افزودن خدمت'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن خدمت'}
        saving={saving}
        error={error}
        size="xl"
      >
        <Tabs defaultValue="basic" className="w-full">
          <TabsList variant="line" className="mb-4 flex-wrap">
            <TabsTrigger value="basic">محتوای اصلی</TabsTrigger>
            <TabsTrigger value="details">توانمندی‌ها و مشخصات</TabsTrigger>
            <TabsTrigger value="media">تصاویر و دستگاه‌ها</TabsTrigger>
            <TabsTrigger value="seo">انتشار و سئو</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="عنوان فارسی" required value={form.titleFa} onChange={(value) => setForm({ ...form, titleFa: value })} />
              <TextField label="عنوان انگلیسی" dir="ltr" value={form.titleEn} onChange={(value) => setForm({ ...form, titleEn: value })} />
              <TextField label="نامک (Slug)" dir="ltr" value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
              <TextField label="کد خدمت" dir="ltr" value={form.code} onChange={(value) => setForm({ ...form, code: value })} />
              <TextField label="نام آیکون (Lucide)" dir="ltr" hint="مثلاً Printer یا Package" value={form.iconName} onChange={(value) => setForm({ ...form, iconName: value })} />
              <TextField label="زمان تحویل (فارسی)" value={form.turnaroundTimeFa} onChange={(value) => setForm({ ...form, turnaroundTimeFa: value })} placeholder="مثلاً ۳ تا ۵ روز کاری" />
              <TextField label="Turnaround (English)" dir="ltr" value={form.turnaroundTimeEn} onChange={(value) => setForm({ ...form, turnaroundTimeEn: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextAreaField label="خلاصه فارسی" rows={3} value={form.summaryFa} onChange={(value) => setForm({ ...form, summaryFa: value })} />
              <TextAreaField label="Summary (English)" dir="ltr" rows={3} value={form.summaryEn} onChange={(value) => setForm({ ...form, summaryEn: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <RichTextEditor label="توضیحات فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
              <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
            </FieldGrid>
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            <FormSection title="توانمندی‌ها" description="موارد کلیدی هر خدمت را به صورت دو زبانه وارد کنید.">
              <TextPairList label="توانمندی‌ها" rows={form.capabilities} onChange={(rows) => setForm({ ...form, capabilities: rows })} addLabel="افزودن توانمندی" placeholderFa="توانمندی فارسی" />
            </FormSection>
            <FormSection title="مشخصات فنی (بر اساس زبان)" description="هر مشخصه در یک خط و به شکل «عنوان | مقدار» وارد شود.">
              <FieldGrid cols={2}>
                <TextAreaField label="مشخصات فارسی" rows={4} value={form.specsFa} onChange={(value) => setForm({ ...form, specsFa: value })} placeholder={'حداکثر عرض | ۷۰ در ۱۰۰ سانتی‌متر\nرزولوشن | ۱۲۰۰ dpi'} />
                <TextAreaField label="Specifications (English)" dir="ltr" rows={4} value={form.specsEn} onChange={(value) => setForm({ ...form, specsEn: value })} placeholder={'Max width | 70 x 100 cm'} />
              </FieldGrid>
            </FormSection>
          </TabsContent>

          <TabsContent value="media" className="space-y-4">
            <FormSection title="تصاویر خدمت">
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
            </FormSection>
            <FormSection title="دستگاه‌های مرتبط">
              <MultiSelectField
                label="دستگاه‌ها"
                hint="دستگاه‌هایی که این خدمت را پشتیبانی می‌کنند انتخاب کنید."
                options={machineOptions}
                selected={form.machineIds}
                onChange={(next) => setForm({ ...form, machineIds: next })}
                emptyText="هنوز دستگاهی تعریف نشده است؛ از منوی «دستگاه‌ها» دستگاه‌ها را اضافه کنید."
              />
            </FormSection>
          </TabsContent>

          <TabsContent value="seo" className="space-y-4">
            <FormSection title="انتشار">
              <FieldGrid cols={2}>
                <SelectField label="وضعیت انتشار" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={PUBLISH_STATUS_OPTIONS} />
                <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
              </FieldGrid>
              <SwitchField label="خدمت ویژه" description="خدمات ویژه در بخش‌های شاخص وب‌سایت نمایش داده می‌شوند." checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
            </FormSection>
            <FormSection title="تنظیمات سئو (SEO)">
              <FieldGrid cols={2}>
                <TextField label="عنوان سئو (فارسی)" value={form.metaTitleFa} onChange={(value) => setForm({ ...form, metaTitleFa: value })} />
                <TextField label="Meta title (English)" dir="ltr" value={form.metaTitleEn} onChange={(value) => setForm({ ...form, metaTitleEn: value })} />
              </FieldGrid>
              <FieldGrid cols={2}>
                <TextAreaField label="توضیحات متا (فارسی)" rows={3} value={form.metaDescriptionFa} onChange={(value) => setForm({ ...form, metaDescriptionFa: value })} />
                <TextAreaField label="Meta description (English)" dir="ltr" rows={3} value={form.metaDescriptionEn} onChange={(value) => setForm({ ...form, metaDescriptionEn: value })} />
              </FieldGrid>
            </FormSection>
          </TabsContent>
        </Tabs>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف خدمت؟"
        description={deleteTarget ? `خدمت «${getText(deleteTarget.texts, 'title', 'fa')}» حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
