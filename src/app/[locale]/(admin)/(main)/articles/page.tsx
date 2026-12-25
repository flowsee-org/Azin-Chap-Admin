'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, FileText, Star } from 'lucide-react';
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
  SelectField,
  SwitchField,
  TextAreaField,
  TextField,
} from '@/components/admin/FormFields';
import { MediaUploadField } from '@/components/admin/MediaUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type ArticleForm = {
  titleFa: string; titleEn: string; slug: string; categoryId: string;
  excerptFa: string; excerptEn: string; contentFa: string; contentEn: string;
  authorName: string; readingMinutes: string; status: string; featured: boolean;
  priority: string; coverId: string; coverPreview: string; tagsText: string;
  metaTitleFa: string; metaTitleEn: string; metaDescriptionFa: string; metaDescriptionEn: string;
};

const emptyForm = (): ArticleForm => ({
  titleFa: '', titleEn: '', slug: '', categoryId: '',
  excerptFa: '', excerptEn: '', contentFa: '', contentEn: '',
  authorName: '', readingMinutes: '4', status: 'DRAFT', featured: false,
  priority: '0', coverId: '', coverPreview: '', tagsText: '',
  metaTitleFa: '', metaTitleEn: '', metaDescriptionFa: '', metaDescriptionEn: '',
});

export default function ArticlesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<ArticleForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/content?type=articles`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری مقالات انجام نشد.');
      setItems(data.items || []);
      setCategories(data.categories || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری مقالات انجام نشد.');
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

  const filtered = useMemo(() => items.filter((item) => {
    if (statusFilter && item.status !== statusFilter) return false;
    if (!query.trim()) return true;
    const haystack = `${getText(item.texts, 'title', 'fa')} ${getText(item.texts, 'title', 'en')} ${item.slug || ''}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, query, statusFilter]);

  const categoryOptions = categories.map((category) => ({
    value: category.id,
    label: getText(category.texts, 'name', 'fa') || category.slug,
  }));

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
      titleFa: fa.title || '', titleEn: en.title || '', slug: item.slug || '',
      categoryId: item.categoryId || '',
      excerptFa: fa.excerpt || '', excerptEn: en.excerpt || '',
      contentFa: fa.content || '', contentEn: en.content || '',
      authorName: fa.authorName || '', readingMinutes: String(item.readingMinutes ?? 4),
      status: item.status || 'DRAFT', featured: Boolean(item.featured),
      priority: String(item.priority ?? 0),
      coverId: item.coverId || '', coverPreview: item.cover?.publicUrl || '',
      tagsText: (item.tags || []).map((tag: any) => tag.name).join('، '),
      metaTitleFa: item.seo?.metaTitleFa || '', metaTitleEn: item.seo?.metaTitleEn || '',
      metaDescriptionFa: item.seo?.metaDescriptionFa || '', metaDescriptionEn: item.seo?.metaDescriptionEn || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.titleFa.trim()) { setError('عنوان فارسی مقاله الزامی است.'); return; }
    if (!form.contentFa.trim()) { setError('متن کامل مقاله فارسی الزامی است.'); return; }
    if ((form.titleEn.trim() || form.contentEn.trim()) && (!form.titleEn.trim() || !form.contentEn.trim())) {
      setError('برای نسخه انگلیسی مقاله، عنوان و متن انگلیسی را کامل وارد کنید.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const tags = form.tagsText.split(/[,،\n]/).map((tag) => tag.trim()).filter(Boolean);
      const payload = {
        type: 'article',
        ...(editing ? { id: editing.id } : {}),
        titleFa: form.titleFa, titleEn: form.titleEn, slug: form.slug,
        categoryId: form.categoryId || null,
        excerptFa: form.excerptFa, excerptEn: form.excerptEn,
        contentFa: form.contentFa, contentEn: form.contentEn,
        authorName: form.authorName,
        readingMinutes: Number(form.readingMinutes) || 4,
        status: form.status, featured: form.featured,
        priority: Number(form.priority) || 0,
        coverId: form.coverId, tags,
        metaTitleFa: form.metaTitleFa, metaTitleEn: form.metaTitleEn,
        metaDescriptionFa: form.metaDescriptionFa, metaDescriptionEn: form.metaDescriptionEn,
      };
      const response = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره مقاله انجام نشد.');
      setOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات مقاله ذخیره شد.' : 'مقاله جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره مقاله انجام نشد.');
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
        body: JSON.stringify({ type: 'article', id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف مقاله انجام نشد.');
      setDeleteTarget(null);
      setNotice('مقاله حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف مقاله انجام نشد.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="مقالات"
        description="مقالات فارسی و انگلیسی، دسته‌بندی، تصویر شاخص، برچسب‌ها، اولویت نمایش و سئو را مدیریت کنید."
        icon={<BookOpen className="size-6" />}
        actions={<AddButton onClick={openCreate}>مقاله جدید</AddButton>}
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در مقالات…" />
          <div className="w-full sm:w-48">
            <SelectField
              value={statusFilter || 'ALL'}
              onChange={(value) => setStatusFilter(value === 'ALL' ? '' : value)}
              options={[{ value: 'ALL', label: 'همه وضعیت‌ها' }, ...PUBLISH_STATUS_OPTIONS]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingBlock label="در حال بارگذاری مقالات…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<FileText className="size-6" />}
            title="مقاله‌ای پیدا نشد"
            description={query || statusFilter ? 'فیلترها را تغییر دهید یا مقاله جدیدی اضافه کنید.' : 'هنوز مقاله‌ای ثبت نشده است.'}
            action={<AddButton onClick={openCreate}>مقاله جدید</AddButton>}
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
                  <TableCell isHeader className={tableHeadClass}>اولویت</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const categoryFa = getText(item.category?.texts, 'name', 'fa');
                  return (
                    <TableRow key={item.id} className={tableRowClass}>
                      <TableCell className={tableCellClass}>
                        <div className="grid h-12 w-16 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                          {item.cover?.publicUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={resolveAssetUrl(item.cover.publicUrl)} alt={getText(item.texts, 'title', 'fa')} className="h-full w-full object-cover" />
                          ) : (
                            <BookOpen className="size-5 text-gray-400" />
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
                      <TableCell className={tableCellClass}>{categoryFa || '—'}</TableCell>
                      <TableCell className={tableCellClass}>
                        <Badge color={item.status === 'PUBLISHED' ? 'success' : 'warning'} size="sm">
                          {PUBLISH_STATUS_LABEL[item.status] || item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className={tableCellClass}>{item.priority ?? 0}</TableCell>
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
        {!loading && filtered.length > 0 ? (
          <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
            {filtered.length.toLocaleString('fa-IR')} مقاله نمایش داده می‌شود.
          </div>
        ) : null}
      </TableCard>

      <FormDialog
        open={open}
        onOpenChange={(next) => { if (!next) { setOpen(false); setEditing(null); } }}
        title={editing ? 'ویرایش مقاله' : 'افزودن مقاله'}
        description="عنوان و متن فارسی الزامی است؛ نسخه انگلیسی در صورت تکمیل هر دو فیلد عنوان و متن ذخیره می‌شود."
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن مقاله'}
        saving={saving}
        error={error}
        size="xl"
      >
        <Tabs defaultValue="content" className="w-full">
          <TabsList variant="line" className="mb-4 flex-wrap">
            <TabsTrigger value="content">محتوای مقاله</TabsTrigger>
            <TabsTrigger value="publish">انتشار و نمایش</TabsTrigger>
            <TabsTrigger value="seo">سئو</TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="space-y-4">
            <FieldGrid cols={2}>
              <TextField label="عنوان فارسی" required value={form.titleFa} onChange={(value) => setForm({ ...form, titleFa: value })} />
              <TextField label="عنوان انگلیسی" dir="ltr" value={form.titleEn} onChange={(value) => setForm({ ...form, titleEn: value })} />
              <TextField label="نامک (Slug)" dir="ltr" value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
              <SelectField label="دسته‌بندی" value={form.categoryId} onChange={(value) => setForm({ ...form, categoryId: value })} options={categoryOptions} placeholder="بدون دسته‌بندی" />
              <TextField label="نام نویسنده" value={form.authorName} onChange={(value) => setForm({ ...form, authorName: value })} />
              <TextField label="زمان مطالعه (دقیقه)" type="number" min={1} max={180} dir="ltr" value={form.readingMinutes} onChange={(value) => setForm({ ...form, readingMinutes: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextAreaField label="خلاصه فارسی" rows={3} value={form.excerptFa} onChange={(value) => setForm({ ...form, excerptFa: value })} />
              <TextAreaField label="Excerpt (English)" dir="ltr" rows={3} value={form.excerptEn} onChange={(value) => setForm({ ...form, excerptEn: value })} />
            </FieldGrid>
            <RichTextEditor label="متن کامل مقاله (فارسی)" value={form.contentFa} onChange={(html) => setForm((prev) => ({ ...prev, contentFa: html }))} dir="rtl" required placeholder="متن مقاله فارسی را اینجا بنویسید…" />
            <RichTextEditor label="Content (English)" value={form.contentEn} onChange={(html) => setForm((prev) => ({ ...prev, contentEn: html }))} dir="ltr" placeholder="Write the English article content here..." />
          </TabsContent>

          <TabsContent value="publish" className="space-y-4">
            <FormSection title="تصویر شاخص">
              <MediaUploadField
                label="تصویر شاخص مقاله"
                mediaId={form.coverId}
                previewUrl={form.coverPreview}
                onChange={({ id, url }) => setForm({ ...form, coverId: id, coverPreview: url })}
              />
            </FormSection>
            <FormSection title="انتشار و اولویت">
              <FieldGrid cols={2}>
                <SelectField label="وضعیت انتشار" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={PUBLISH_STATUS_OPTIONS} />
                <TextField label="اولویت نمایش" type="number" dir="ltr" hint="عدد بزرگ‌تر زودتر نمایش داده می‌شود." value={form.priority} onChange={(value) => setForm({ ...form, priority: value })} />
              </FieldGrid>
              <SwitchField label="مقاله ویژه" description="مقالات ویژه پیش از سایر مقالات در وب‌سایت نمایش داده می‌شوند." checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
            </FormSection>
            <FormSection title="برچسب‌ها">
              <TextField label="برچسب‌ها" hint="برچسب‌ها را با ویرگول (،) جدا کنید." value={form.tagsText} onChange={(value) => setForm({ ...form, tagsText: value })} placeholder="چاپ، بسته‌بندی، مقوا" />
            </FormSection>
          </TabsContent>

          <TabsContent value="seo" className="space-y-4">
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
        title="حذف مقاله؟"
        description={deleteTarget ? `مقاله «${getText(deleteTarget.texts, 'title', 'fa')}» برای همیشه حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
