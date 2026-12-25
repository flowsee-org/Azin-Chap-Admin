'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Boxes, GripVertical, LoaderCircle, Package, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { PUBLISH_STATUS_LABEL, PUBLISH_STATUS_OPTIONS, getLocalized, getText } from '@/lib/admin-format';
import {
  AddButton,
  ConfirmDialog,
  EmptyBlock,
  FormDialog,
  LoadingBlock,
  Notice,
  PageHeader,
  RowActions,
  SearchInput,
  TableCard,
  tableCellClass,
  tableHeadClass,
  tableRowClass,
} from '@/components/admin/AdminKit';
import {
  FieldGrid,
  FormSection,
  MultiSelectField,
  SelectField,
  SpecPairList,
  SwitchField,
  TextAreaField,
  TextField,
  TextPairList,
  type SpecPair,
  type TextPair,
} from '@/components/admin/FormFields';
import { MediaUploadField } from '@/components/admin/MediaUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AltGalleryField, type GalleryImageRow } from '@/components/admin/AltGalleryField';

type ProductForm = {
  titleFa: string; titleEn: string; slug: string; categoryId: string;
  specCode: string; minimumOrderQty: string; sortOrder: string;
  summaryFa: string; summaryEn: string; descriptionFa: string; descriptionEn: string;
  status: string; featured: boolean; coverId: string; coverPreview: string;
  images: GalleryImageRow[]; specs: SpecPair[]; features: TextPair[];
  finishingOptionIds: string[]; metaTitleFa: string; metaTitleEn: string;
  metaDescriptionFa: string; metaDescriptionEn: string;
};

const emptyForm = (): ProductForm => ({
  titleFa: '', titleEn: '', slug: '', categoryId: '',
  specCode: '', minimumOrderQty: '', sortOrder: '0',
  summaryFa: '', summaryEn: '', descriptionFa: '', descriptionEn: '',
  status: 'DRAFT', featured: false, coverId: '', coverPreview: '',
  images: [], specs: [], features: [], finishingOptionIds: [],
  metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
});

export default function ProductsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [finishingOptions, setFinishingOptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/content?type=products`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری محصولات انجام نشد.');
      setItems(data.items || []);
      setCategories(data.categories || []);
      setFinishingOptions(data.finishingOptions || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری محصولات انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const categoryLabel = (item: any) => getText(item.category?.texts, 'name', 'fa') || '—';

  const filtered = useMemo(() => items.filter((item) => {
    if (categoryFilter && item.categoryId !== categoryFilter) return false;
    if (!query.trim()) return true;
    const haystack = `${getText(item.texts, 'title', 'fa')} ${getText(item.texts, 'title', 'en')} ${item.slug || ''} ${categoryLabel(item)}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, query, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      titleFa: fa.title || '',
      titleEn: en.title || '',
      slug: item.slug || '',
      categoryId: item.categoryId || '',
      specCode: item.specCode || '',
      minimumOrderQty: item.minimumOrderQty != null ? String(item.minimumOrderQty) : '',
      sortOrder: String(item.sortOrder ?? 0),
      summaryFa: fa.summary || '',
      summaryEn: en.summary || '',
      descriptionFa: fa.description || '',
      descriptionEn: en.description || '',
      status: item.status || 'DRAFT',
      featured: Boolean(item.featured),
      coverId: item.coverId || '',
      coverPreview: item.cover?.publicUrl || '',
      images: (item.images || []).map((image: any) => ({
        mediaId: image.mediaId,
        publicUrl: image.media?.publicUrl || '',
        altFa: image.altFa || '',
        altEn: image.altEn || '',
      })),
      specs: (item.specs || []).map((spec: any) => {
        const sfa = getLocalized(spec.texts, 'fa') || {};
        const sen = getLocalized(spec.texts, 'en') || {};
        return { labelFa: sfa.label || '', valueFa: sfa.value || '', labelEn: sen.label || '', valueEn: sen.value || '' };
      }),
      features: (item.features || []).map((feature: any) => {
        const ffa = getLocalized(feature.texts, 'fa') || {};
        const fen = getLocalized(feature.texts, 'en') || {};
        return { textFa: ffa.text || '', textEn: fen.text || '' };
      }),
      finishingOptionIds: (item.finishing || []).map((entry: any) => entry.optionId),
      metaTitleFa: item.seo?.metaTitleFa || '',
      metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '',
      metaDescriptionEn: item.seo?.metaDescriptionEn || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.titleFa.trim()) { setError('عنوان فارسی محصول الزامی است.'); return; }
    if (!form.categoryId) { setError('دسته‌بندی محصول را انتخاب کنید.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        type: 'product',
        ...(editing ? { id: editing.id } : {}),
        titleFa: form.titleFa, titleEn: form.titleEn, slug: form.slug,
        categoryId: form.categoryId, specCode: form.specCode,
        minimumOrderQty: form.minimumOrderQty === '' ? null : Number(form.minimumOrderQty),
        sortOrder: Number(form.sortOrder) || 0,
        summaryFa: form.summaryFa, summaryEn: form.summaryEn,
        descriptionFa: form.descriptionFa, descriptionEn: form.descriptionEn,
        status: form.status, featured: form.featured,
        coverId: form.coverId,
        images: form.images.map((row) => ({ mediaId: row.mediaId, altFa: row.altFa, altEn: row.altEn })),
        specs: form.specs,
        features: form.features,
        finishingOptionIds: form.finishingOptionIds,
        metaTitleFa: form.metaTitleFa, metaTitleEn: form.metaTitleEn,
        metaDescriptionFa: form.metaDescriptionFa, metaDescriptionEn: form.metaDescriptionEn,
      };
      const response = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره محصول انجام نشد.');
      setOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات محصول ذخیره شد.' : 'محصول جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره محصول انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'product', id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف محصول انجام نشد.');
      setDeleteTarget(null);
      setNotice('محصول حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف محصول انجام نشد.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: getText(category.texts, 'name', 'fa') || category.slug,
  }));
  const finishingSelectOptions = finishingOptions.map((option) => ({
    value: option.id,
    label: getText(option.texts, 'name', 'fa') || option.slug,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="محصولات"
        description="محصولات کاتالوگ، مشخصات فنی، گالری تصاویر، گزینه‌های تکمیل و سئوی هر محصول را مدیریت کنید."
        icon={<Boxes className="size-6" />}
        actions={<AddButton onClick={openCreate}>محصول جدید</AddButton>}
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در محصولات…" />
          <div className="w-full sm:w-56">
            <SelectField
              value={categoryFilter || 'ALL'}
              onChange={(value) => setCategoryFilter(value === 'ALL' ? '' : value)}
              options={[{ value: 'ALL', label: 'همه دسته‌بندی‌ها' }, ...categoryOptions]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingBlock label="در حال بارگذاری محصولات…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Package className="size-6" />}
            title="محصولی پیدا نشد"
            description={query || categoryFilter ? 'فیلترها را تغییر دهید یا محصول جدیدی اضافه کنید.' : 'هنوز محصولی ثبت نشده است.'}
            action={<AddButton onClick={openCreate}>محصول جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>تصویر</TableCell>
                  <TableCell isHeader className={tableHeadClass}>عنوان</TableCell>
                  <TableCell isHeader className={tableHeadClass}>دسته‌بندی</TableCell>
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
                          <Package className="size-5 text-gray-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800 dark:text-white/90">{getText(item.texts, 'title', 'fa') || 'بدون عنوان'}</span>
                        {item.featured ? <Star className="size-3.5 fill-amber-400 text-amber-400" /> : null}
                      </div>
                      <span className="mt-0.5 block text-xs text-gray-400" dir="ltr">{item.slug}</span>
                    </TableCell>
                    <TableCell className={tableCellClass}>{categoryLabel(item)}</TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={item.status === 'PUBLISHED' ? 'success' : 'warning'} size="sm">
                        {PUBLISH_STATUS_LABEL[item.status] || item.status}
                      </Badge>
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
        {!loading && filtered.length > 0 ? (
          <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
            {filtered.length.toLocaleString('fa-IR')} محصول نمایش داده می‌شود.
          </div>
        ) : null}
      </TableCard>

      <FormDialog
        open={open}
        onOpenChange={(next) => { if (!next) { setOpen(false); setEditing(null); } }}
        title={editing ? 'ویرایش محصول' : 'افزودن محصول'}
        description="اطلاعات محصول را در بخش‌های زیر کامل کنید. فقط عنوان فارسی و دسته‌بندی الزامی است."
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن محصول'}
        saving={saving}
        error={error}
        size="xl"
      >
        <Tabs defaultValue="basic" className="w-full">
          <TabsList variant="line" className="mb-4 flex-wrap">
            <TabsTrigger value="basic">محتوای اصلی</TabsTrigger>
            <TabsTrigger value="specs">مشخصات و ویژگی‌ها</TabsTrigger>
            <TabsTrigger value="media">تصاویر و تکمیل</TabsTrigger>
            <TabsTrigger value="seo">انتشار و سئو</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="عنوان فارسی" required value={form.titleFa} onChange={(value) => setForm({ ...form, titleFa: value })} />
              <TextField label="عنوان انگلیسی" dir="ltr" value={form.titleEn} onChange={(value) => setForm({ ...form, titleEn: value })} />
              <TextField label="نامک (Slug)" dir="ltr" hint="در صورت خالی ماندن، از عنوان ساخته می‌شود." value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
              <SelectField label="دسته‌بندی" required value={form.categoryId} onChange={(value) => setForm({ ...form, categoryId: value })} options={categoryOptions} />
              <TextField label="کد فنی محصول" dir="ltr" value={form.specCode} onChange={(value) => setForm({ ...form, specCode: value })} placeholder="AC-PP-03" />
              <TextField label="حداقل سفارش" type="number" min={0} dir="ltr" value={form.minimumOrderQty} onChange={(value) => setForm({ ...form, minimumOrderQty: value })} placeholder="اختیاری" />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextAreaField label="توضیح کوتاه فارسی" rows={3} value={form.summaryFa} onChange={(value) => setForm({ ...form, summaryFa: value })} />
              <TextAreaField label="Short description (English)" dir="ltr" rows={3} value={form.summaryEn} onChange={(value) => setForm({ ...form, summaryEn: value })} />
            </FieldGrid>
            <RichTextEditor label="توضیحات کامل محصول (فارسی)" value={form.descriptionFa} onChange={(html) => setForm((prev) => ({ ...prev, descriptionFa: html }))} dir="rtl" placeholder="توضیحات کامل محصول فارسی را اینجا بنویسید…" />
            <RichTextEditor label="Full description (English)" value={form.descriptionEn} onChange={(html) => setForm((prev) => ({ ...prev, descriptionEn: html }))} dir="ltr" placeholder="Write the full English product description here..." />
          </TabsContent>

          <TabsContent value="specs" className="space-y-4">
            <FormSection title="مشخصات فنی" description="هر ردیف شامل عنوان و مقدار فارسی و انگلیسی است و به ترتیب در صفحه محصول نمایش داده می‌شود.">
              <SpecPairList label="مشخصات" rows={form.specs} onChange={(rows) => setForm({ ...form, specs: rows })} />
            </FormSection>
            <FormSection title="ویژگی‌ها" description="ویژگی‌های برجسته محصول را به صورت فهرست دو زبانه وارد کنید.">
              <TextPairList label="ویژگی‌ها" rows={form.features} onChange={(rows) => setForm({ ...form, features: rows })} addLabel="افزودن ویژگی" placeholderFa="ویژگی فارسی" />
            </FormSection>
          </TabsContent>

          <TabsContent value="media" className="space-y-4">
            <FormSection title="تصویر شاخص و گالری" description="تصاویر از کتابخانه رسانه بارگذاری و ذخیره می‌شوند.">
              <MediaUploadField
                label="تصویر شاخص"
                mediaId={form.coverId}
                previewUrl={form.coverPreview}
                onChange={({ id, url }) => setForm({ ...form, coverId: id, coverPreview: url })}
              />
              <AltGalleryField
                label="گالری تصاویر محصول"
                hint="برای هر تصویر متن جایگزین فارسی و انگلیسی وارد کنید."
                rows={form.images}
                onChange={(rows) => setForm({ ...form, images: rows })}
              />
            </FormSection>
            <FormSection title="گزینه‌های تکمیل و پس‌ازچاپ" description="گزینه‌های قابل ارائه برای این محصول را انتخاب کنید.">
              <MultiSelectField
                label="گزینه‌های تکمیل"
                options={finishingSelectOptions}
                selected={form.finishingOptionIds}
                onChange={(next) => setForm({ ...form, finishingOptionIds: next })}
                emptyText="هنوز گزینه تکمیلی تعریف نشده است؛ از منوی «گزینه‌های تکمیل» آن‌ها را اضافه کنید."
              />
            </FormSection>
          </TabsContent>

          <TabsContent value="seo" className="space-y-4">
            <FormSection title="انتشار">
              <FieldGrid cols={2}>
                <SelectField label="وضعیت انتشار" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={PUBLISH_STATUS_OPTIONS} />
                <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
              </FieldGrid>
              <SwitchField label="محصول ویژه" description="محصولات ویژه با نشان ستاره در وب‌سایت نمایش داده می‌شوند." checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
            </FormSection>
            <FormSection title="تنظیمات سئو (SEO)" description="در صورت خالی بودن، عنوان و خلاصه محصول استفاده می‌شود.">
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
        title="حذف محصول؟"
        description={deleteTarget ? `محصول «${getText(deleteTarget.texts, 'title', 'fa')}» برای همیشه حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
