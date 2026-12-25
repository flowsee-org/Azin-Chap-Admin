'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Cog, Factory } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import {
  MACHINE_TYPE_LABEL, MACHINE_TYPE_OPTIONS, getLocalized, getText, specsJsonToText,
} from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import {
  FieldGrid, FormSection, MultiSelectField, SelectField, SwitchField, TextAreaField, TextField, TextPairList, type TextPair,
} from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { GalleryUploadField } from '@/components/admin/MediaUploadField';

type Form = {
  nameFa: string; nameEn: string; slug: string; model: string; manufacturer: string;
  origin: string; maxFormat: string; type: string; active: boolean; sortOrder: string;
  speedFa: string; speedEn: string; descriptionFa: string; descriptionEn: string;
  code: string; categoryFa: string; categoryEn: string; subtitleFa: string; subtitleEn: string;
  specsFa: string; specsEn: string; features: TextPair[]; serviceIds: string[]; imageIds: string[];
  imagePreviews: string[];
};
const emptyForm = (): Form => ({
  nameFa: '', nameEn: '', slug: '', model: '', manufacturer: '', origin: '', maxFormat: '',
  type: 'OTHER', active: true, sortOrder: '0', speedFa: '', speedEn: '',
  descriptionFa: '', descriptionEn: '', code: '', categoryFa: '', categoryEn: '',
  subtitleFa: '', subtitleEn: '', specsFa: '', specsEn: '', features: [], serviceIds: [],
  imageIds: [], imagePreviews: [],
});

export default function MachinesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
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
      const [machinesRes, servicesRes] = await Promise.all([
        fetch(`${BASE_PATH}/api/admin/machines`, { cache: 'no-store' }),
        fetch(`${BASE_PATH}/api/admin/services`, { cache: 'no-store' }),
      ]);
      const machinesData = await machinesRes.json();
      const servicesData = await servicesRes.json();
      if (!machinesRes.ok) throw new Error(machinesData?.error || 'بارگذاری دستگاه‌ها انجام نشد.');
      setItems(machinesData.items || []);
      setServices(servicesRes.ok ? servicesData.items || [] : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری دستگاه‌ها انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => items.filter((item) => {
    if (!query.trim()) return true;
    const haystack = `${getText(item.texts, 'name', 'fa')} ${getText(item.texts, 'name', 'en')} ${item.model || ''} ${item.slug || ''} ${item.manufacturer || ''}`;
    return haystack.toLowerCase().includes(query.trim().toLowerCase());
  }), [items, query]);

  const serviceOptions = services.map((service) => ({
    value: service.id,
    label: getText(service.texts, 'title', 'fa') || service.slug,
    description: service.code || service.slug,
  }));

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      nameFa: fa.name || '', nameEn: en.name || '', slug: item.slug || '',
      model: item.model || '', manufacturer: item.manufacturer || '', origin: item.origin || '',
      maxFormat: item.maxFormat || '', type: item.type || 'OTHER', active: item.active !== false,
      sortOrder: String(item.sortOrder ?? 0), speedFa: fa.speed || '', speedEn: en.speed || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      code: fa.code || '', categoryFa: fa.category || '', categoryEn: en.category || '',
      subtitleFa: fa.subtitle || '', subtitleEn: en.subtitle || '',
      specsFa: specsJsonToText(fa.specs), specsEn: specsJsonToText(en.specs),
      features: (item.features || []).map((feature: any) => {
        const ffa = getLocalized(feature.texts, 'fa') || {};
        const fen = getLocalized(feature.texts, 'en') || {};
        return { textFa: ffa.text || '', textEn: fen.text || '' };
      }),
      serviceIds: (item.services || []).map((entry: any) => entry.serviceId),
      imageIds: (item.images || []).map((image: any) => image.mediaId),
      imagePreviews: (item.images || []).map((image: any) => image.media?.publicUrl || ''),
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.nameFa.trim()) { setError('نام فارسی دستگاه الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { id: editing.id } : {}),
        sortOrder: Number(form.sortOrder) || 0,
      };
      delete (payload as Record<string, unknown>).imagePreviews;
      const response = await fetch(`${BASE_PATH}/api/admin/machines`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره دستگاه انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات دستگاه ذخیره شد.' : 'دستگاه جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره دستگاه انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/machines`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف دستگاه انجام نشد.');
      setDeleteTarget(null); setNotice('دستگاه حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف دستگاه انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="دستگاه‌ها و تجهیزات"
        description="مشخصات فنی، سرعت، ویژگی‌ها، خدمات مرتبط و تصاویر ماشین‌آلات تولیدی را مدیریت کنید."
        icon={<Cog className="size-6" />}
        actions={<AddButton onClick={openCreate}>دستگاه جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در دستگاه‌ها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری دستگاه‌ها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Factory className="size-6" />}
            title="دستگاهی پیدا نشد"
            description="ماشین‌آلات تولیدی را اضافه کنید تا در صفحه دستگاه‌ها و خدمات مرتبط نمایش داده شوند."
            action={<AddButton onClick={openCreate}>دستگاه جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>دستگاه</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نوع</TableCell>
                  <TableCell isHeader className={tableHeadClass}>مدل / سازنده</TableCell>
                  <TableCell isHeader className={tableHeadClass}>خدمات</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-3">
                        <div className="grid h-11 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                          {item.images?.[0]?.media?.publicUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={resolveAssetUrl(item.images[0].media.publicUrl)} alt={getText(item.texts, 'name', 'fa')} className="h-full w-full object-cover" />
                          ) : (
                            <Cog className="size-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800 dark:text-white/90">{getText(item.texts, 'name', 'fa') || '—'}</p>
                          <p className="text-xs text-gray-400" dir="ltr">{item.slug}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color="info" variant="light" size="sm">{MACHINE_TYPE_LABEL[item.type] || item.type}</Badge>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <span className="block">{item.model || '—'}</span>
                      <span className="block text-xs text-gray-400">{item.manufacturer || ''}</span>
                    </TableCell>
                    <TableCell className={tableCellClass}>{(item.services || []).length.toLocaleString('fa-IR')}</TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={item.active !== false ? 'success' : 'gray'} size="sm">{item.active !== false ? 'فعال' : 'غیرفعال'}</Badge>
                    </TableCell>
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
        title={editing ? 'ویرایش دستگاه' : 'افزودن دستگاه'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن دستگاه'}
        saving={saving}
        error={error}
        size="xl"
      >
        <Tabs defaultValue="basic" className="w-full">
          <TabsList variant="line" className="mb-4 flex-wrap">
            <TabsTrigger value="basic">اطلاعات اصلی</TabsTrigger>
            <TabsTrigger value="details">ویژگی‌ها و مشخصات</TabsTrigger>
            <TabsTrigger value="media">تصاویر و خدمات</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="نام فارسی" required value={form.nameFa} onChange={(value) => setForm({ ...form, nameFa: value })} />
              <TextField label="نام انگلیسی" dir="ltr" value={form.nameEn} onChange={(value) => setForm({ ...form, nameEn: value })} />
              <TextField label="نامک (Slug)" dir="ltr" value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
              <SelectField label="نوع دستگاه" value={form.type} onChange={(value) => setForm({ ...form, type: value })} options={MACHINE_TYPE_OPTIONS} />
              <TextField label="مدل" dir="ltr" value={form.model} onChange={(value) => setForm({ ...form, model: value })} />
              <TextField label="سازنده" dir="ltr" value={form.manufacturer} onChange={(value) => setForm({ ...form, manufacturer: value })} />
              <TextField label="کشور سازنده / مبدأ" dir="ltr" value={form.origin} onChange={(value) => setForm({ ...form, origin: value })} />
              <TextField label="حداکثر ابعاد / فرمت" dir="ltr" value={form.maxFormat} onChange={(value) => setForm({ ...form, maxFormat: value })} placeholder="مثلاً 70 x 100 cm" />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextField label="زیرعنوان (فارسی)" value={form.subtitleFa} onChange={(value) => setForm({ ...form, subtitleFa: value })} />
              <TextField label="Subtitle (English)" dir="ltr" value={form.subtitleEn} onChange={(value) => setForm({ ...form, subtitleEn: value })} />
              <TextField label="دسته‌بندی (فارسی)" value={form.categoryFa} onChange={(value) => setForm({ ...form, categoryFa: value })} placeholder="مثلاً چاپ افست" />
              <TextField label="Category (English)" dir="ltr" value={form.categoryEn} onChange={(value) => setForm({ ...form, categoryEn: value })} />
              <TextField label="کد دستگاه" dir="ltr" value={form.code} onChange={(value) => setForm({ ...form, code: value })} />
              <TextField label="سرعت (فارسی)" value={form.speedFa} onChange={(value) => setForm({ ...form, speedFa: value })} placeholder="مثلاً ۱۵۰۰۰ برگ در ساعت" />
              <TextField label="Speed (English)" dir="ltr" value={form.speedEn} onChange={(value) => setForm({ ...form, speedEn: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <RichTextEditor label="توضیحات فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
              <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
            </FieldGrid>
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            <FormSection title="ویژگی‌ها" description="ویژگی‌های شاخص دستگاه را به صورت دو زبانه وارد کنید.">
              <TextPairList label="ویژگی‌ها" rows={form.features} onChange={(rows) => setForm({ ...form, features: rows })} addLabel="افزودن ویژگی" placeholderFa="ویژگی فارسی" />
            </FormSection>
            <FormSection title="مشخصات فنی (بر اساس زبان)" description="هر مشخصه در یک خط و به شکل «عنوان | مقدار» وارد شود.">
              <FieldGrid cols={2}>
                <TextAreaField label="مشخصات فارسی" rows={4} value={form.specsFa} onChange={(value) => setForm({ ...form, specsFa: value })} placeholder={'حداکثر سرعت | ۱۵۰۰۰ برگ در ساعت\nتعداد رنگ | ۴ رنگ'} />
                <TextAreaField label="Specifications (English)" dir="ltr" rows={4} value={form.specsEn} onChange={(value) => setForm({ ...form, specsEn: value })} placeholder={'Max speed | 15000 sheets/hour'} />
              </FieldGrid>
            </FormSection>
          </TabsContent>

          <TabsContent value="media" className="space-y-4">
            <FormSection title="تصاویر دستگاه">
              <GalleryUploadField
                label="گالری تصاویر"
                mediaIds={form.imageIds}
                previews={form.imagePreviews}
                onChange={({ ids, previews }) => setForm({ ...form, imageIds: ids, imagePreviews: previews })}
              />
            </FormSection>
            <FormSection title="خدمات مرتبط">
              <MultiSelectField
                label="خدمات"
                hint="خدماتی که با این دستگاه ارائه می‌شوند انتخاب کنید."
                options={serviceOptions}
                selected={form.serviceIds}
                onChange={(next) => setForm({ ...form, serviceIds: next })}
                emptyText="هنوز خدمتی تعریف نشده است؛ از منوی «خدمات» خدمات را اضافه کنید."
              />
            </FormSection>
            <FieldGrid cols={2}>
              <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
              <SwitchField label="نمایش در وب‌سایت" checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} />
            </FieldGrid>
          </TabsContent>
        </Tabs>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف دستگاه؟"
        description={deleteTarget ? `دستگاه «${getText(deleteTarget.texts, 'name', 'fa')}» حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
