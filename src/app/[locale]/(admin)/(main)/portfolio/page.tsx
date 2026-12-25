'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, FolderKanban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import {
  PUBLISH_STATUS_LABEL, PUBLISH_STATUS_OPTIONS, dateInputValue, getLocalized, getText,
} from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import {
  FieldGrid, FormSection, MultiSelectField, SelectField, SwitchField, TextAreaField, TextField, TextPairList, type TextPair,
} from '@/components/admin/FormFields';
import { GalleryUploadField, MediaUploadField } from '@/components/admin/MediaUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type Form = {
  titleFa: string; titleEn: string; slug: string; status: string; featured: boolean;
  sortOrder: string; coverId: string; coverPreview: string; productId: string;
  completionDate: string; summaryFa: string; summaryEn: string;
  descriptionFa: string; descriptionEn: string; industryFa: string; industryEn: string;
  materialFa: string; materialEn: string; clientFa: string; clientEn: string;
  clientIds: string[]; deliverables: TextPair[];
  imageIds: string[]; imagePreviews: string[];
  metaTitleFa: string; metaTitleEn: string; metaDescriptionFa: string; metaDescriptionEn: string;
};
const emptyForm = (): Form => ({
  titleFa: '', titleEn: '', slug: '', status: 'DRAFT', featured: false, sortOrder: '0',
  coverId: '', coverPreview: '', productId: '', completionDate: '',
  summaryFa: '', summaryEn: '', descriptionFa: '', descriptionEn: '',
  industryFa: '', industryEn: '', materialFa: '', materialEn: '', clientFa: '', clientEn: '',
  clientIds: [], deliverables: [], imageIds: [], imagePreviews: [],
  metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
});

export default function PortfolioPage() {
  const [items, setItems] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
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
      const [portfolioRes, productsRes, clientsRes] = await Promise.all([
        fetch(`${BASE_PATH}/api/admin/portfolio`, { cache: 'no-store' }),
        fetch(`${BASE_PATH}/api/admin/content?type=products`, { cache: 'no-store' }),
        fetch(`${BASE_PATH}/api/admin/content?type=clients`, { cache: 'no-store' }),
      ]);
      const portfolioData = await portfolioRes.json();
      const productsData = await productsRes.json();
      const clientsData = await clientsRes.json();
      if (!portfolioRes.ok) throw new Error(portfolioData?.error || 'بارگذاری نمونه‌کارها انجام نشد.');
      setItems(portfolioData.items || []);
      setProducts(productsRes.ok ? productsData.items || [] : []);
      setClients(clientsRes.ok ? clientsData.items || [] : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری نمونه‌کارها انجام نشد.');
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
    const fa = getLocalized(item.texts, 'fa') || {};
    const haystack = `${fa.title || ''} ${item.slug || ''} ${fa.industry || ''} ${fa.clientName || ''}`;
    return haystack.toLowerCase().includes(query.trim().toLowerCase());
  }), [items, query]);

  const productOptions = products.map((product) => ({
    value: product.id,
    label: getText(product.texts, 'title', 'fa') || product.slug,
    description: product.slug,
  }));
  const clientOptions = clients.map((client) => ({ value: client.id, label: client.name }));

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      status: item.status || 'DRAFT', featured: Boolean(item.featured),
      sortOrder: String(item.sortOrder ?? 0),
      coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      productId: item.productId || '', completionDate: dateInputValue(item.completionDate),
      summaryFa: fa.summary || '', summaryEn: en.summary || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      industryFa: fa.industry || '', industryEn: en.industry || '',
      materialFa: fa.material || '', materialEn: en.material || '',
      clientFa: fa.clientName || '', clientEn: en.clientName || '',
      clientIds: (item.clients || []).map((entry: any) => entry.clientId),
      deliverables: (item.deliverables || []).map((entry: any) => {
        const dfa = getLocalized(entry.texts, 'fa') || {};
        const den = getLocalized(entry.texts, 'en') || {};
        return { textFa: dfa.text || '', textEn: den.text || '' };
      }),
      imageIds: (item.images || []).map((image: any) => image.mediaId),
      imagePreviews: (item.images || []).map((image: any) => image.media?.publicUrl || ''),
      metaTitleFa: item.seo?.metaTitleFa || '', metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '', metaDescriptionEn: item.seo?.metaDescriptionEn || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.titleFa.trim()) { setError('عنوان فارسی نمونه‌کار الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { id: editing.id } : {}),
        sortOrder: Number(form.sortOrder) || 0,
        completionDate: form.completionDate || null,
      };
      delete (payload as Record<string, unknown>).coverPreview;
      delete (payload as Record<string, unknown>).imagePreviews;
      const response = await fetch(`${BASE_PATH}/api/admin/portfolio`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره نمونه‌کار انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات نمونه‌کار ذخیره شد.' : 'نمونه‌کار جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره نمونه‌کار انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/portfolio`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف نمونه‌کار انجام نشد.');
      setDeleteTarget(null); setNotice('نمونه‌کار حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف نمونه‌کار انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="نمونه‌کارها"
        description="پروژه‌های انجام‌شده، مشتریان مرتبط، اقلام تحویلی، تصاویر و سئوی نمونه‌کارها را مدیریت کنید."
        icon={<BriefcaseBusiness className="size-6" />}
        actions={<AddButton onClick={openCreate}>نمونه‌کار جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در نمونه‌کارها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری نمونه‌کارها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<FolderKanban className="size-6" />}
            title="نمونه‌کاری پیدا نشد"
            description="پروژه‌های شاخص آذین چاپ را اضافه کنید تا در وب‌سایت به نمایش درآیند."
            action={<AddButton onClick={openCreate}>نمونه‌کار جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>نمونه‌کار</TableCell>
                  <TableCell isHeader className={tableHeadClass}>صنعت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>محصول مرتبط</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تاریخ تکمیل</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const fa = getLocalized(item.texts, 'fa') || {};
                  return (
                    <TableRow key={item.id} className={tableRowClass}>
                      <TableCell className={tableCellClass}>
                        <div className="flex items-center gap-3">
                          <div className="grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                            {item.cover?.publicUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={resolveAssetUrl(item.cover.publicUrl)} alt={fa.title || ''} className="h-full w-full object-cover" />
                            ) : (
                              <FolderKanban className="size-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-800 dark:text-white/90">{fa.title || '—'}</span>
                              {item.featured ? <Badge color="primary" size="sm">ویژه</Badge> : null}
                            </div>
                            <span className="mt-0.5 block text-xs text-gray-400" dir="ltr">{item.slug}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className={tableCellClass}>{fa.industry || '—'}</TableCell>
                      <TableCell className={tableCellClass}>{item.product ? getText(item.product.texts, 'title', 'fa') : '—'}</TableCell>
                      <TableCell className={tableCellClass}>
                        <Badge color={item.status === 'PUBLISHED' ? 'success' : 'warning'} size="sm">{PUBLISH_STATUS_LABEL[item.status] || item.status}</Badge>
                      </TableCell>
                      <TableCell className={tableCellClass}>{item.completionDate ? new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(item.completionDate)) : '—'}</TableCell>
                      <TableCell className={tableCellClass}>
                        <RowActions onEdit={() => openEdit(item)} onDelete={() => setDeleteTarget(item)} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </TableCard>

      <FormDialog
        open={open}
        onOpenChange={(next) => { if (!next) { setOpen(false); setEditing(null); } }}
        title={editing ? 'ویرایش نمونه‌کار' : 'افزودن نمونه‌کار'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن نمونه‌کار'}
        saving={saving}
        error={error}
        size="xl"
      >
        <Tabs defaultValue="basic" className="w-full">
          <TabsList variant="line" className="mb-4 flex-wrap">
            <TabsTrigger value="basic">محتوای اصلی</TabsTrigger>
            <TabsTrigger value="details">جزئیات و تحویلی‌ها</TabsTrigger>
            <TabsTrigger value="media">تصاویر و ارتباطات</TabsTrigger>
            <TabsTrigger value="seo">انتشار و سئو</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="عنوان فارسی" required value={form.titleFa} onChange={(value) => setForm({ ...form, titleFa: value })} />
              <TextField label="عنوان انگلیسی" dir="ltr" value={form.titleEn} onChange={(value) => setForm({ ...form, titleEn: value })} />
              <TextField label="نامک (Slug)" dir="ltr" value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
              <TextField label="تاریخ تکمیل" type="date" dir="ltr" value={form.completionDate} onChange={(value) => setForm({ ...form, completionDate: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextAreaField label="خلاصه فارسی" rows={3} value={form.summaryFa} onChange={(value) => setForm({ ...form, summaryFa: value })} />
              <TextAreaField label="Summary (English)" dir="ltr" rows={3} value={form.summaryEn} onChange={(value) => setForm({ ...form, summaryEn: value })} />
            </FieldGrid>
            <RichTextEditor label="توضیحات فارسی" value={form.descriptionFa} onChange={(html) => setForm({ ...form, descriptionFa: html })} />
            <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(html) => setForm({ ...form, descriptionEn: html })} />
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="صنعت (فارسی)" value={form.industryFa} onChange={(value) => setForm({ ...form, industryFa: value })} />
              <TextField label="Industry (English)" dir="ltr" value={form.industryEn} onChange={(value) => setForm({ ...form, industryEn: value })} />
              <TextField label="متریال (فارسی)" value={form.materialFa} onChange={(value) => setForm({ ...form, materialFa: value })} />
              <TextField label="Material (English)" dir="ltr" value={form.materialEn} onChange={(value) => setForm({ ...form, materialEn: value })} />
              <TextField label="نام مشتری (فارسی)" value={form.clientFa} onChange={(value) => setForm({ ...form, clientFa: value })} />
              <TextField label="Client name (English)" dir="ltr" value={form.clientEn} onChange={(value) => setForm({ ...form, clientEn: value })} />
            </FieldGrid>
            <FormSection title="اقلام تحویلی" description="خروجی‌ها و اقلام تحویلی پروژه را به صورت دو زبانه فهرست کنید.">
              <TextPairList label="اقلام تحویلی" rows={form.deliverables} onChange={(rows) => setForm({ ...form, deliverables: rows })} addLabel="افزودن قلم تحویلی" placeholderFa="قلم تحویلی فارسی" />
            </FormSection>
          </TabsContent>

          <TabsContent value="media" className="space-y-4">
            <FormSection title="تصاویر نمونه‌کار">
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
            <FormSection title="ارتباطات">
              <MultiSelectField
                label="مشتریان مرتبط"
                options={clientOptions}
                selected={form.clientIds}
                onChange={(next) => setForm({ ...form, clientIds: next })}
                emptyText="هنوز مشتری‌ای تعریف نشده است؛ از منوی «مشتریان» اضافه کنید."
              />
              <SelectField
                label="محصول مرتبط"
                value={form.productId}
                onChange={(value) => setForm({ ...form, productId: value })}
                options={productOptions}
                placeholder="بدون محصول مرتبط"
              />
            </FormSection>
          </TabsContent>

          <TabsContent value="seo" className="space-y-4">
            <FormSection title="انتشار">
              <FieldGrid cols={2}>
                <SelectField label="وضعیت انتشار" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={PUBLISH_STATUS_OPTIONS} />
                <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
              </FieldGrid>
              <SwitchField label="نمونه‌کار ویژه" checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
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
        title="حذف نمونه‌کار؟"
        description={deleteTarget ? `نمونه‌کار «${getText(deleteTarget.texts, 'title', 'fa')}» حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
