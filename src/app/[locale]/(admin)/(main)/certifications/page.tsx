'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { dateInputValue, formatDateFa, getLocalized, getText } from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import { FieldGrid, FormSection, SwitchField, TextField } from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { MediaUploadField } from '@/components/admin/MediaUploadField';

type Form = {
  titleFa: string; titleEn: string; code: string; issuerReference: string;
  issuedAt: string; expiresAt: string; active: boolean; sortOrder: string;
  documentId: string; documentPreview: string;
  issuerFa: string; issuerEn: string; statusFa: string; statusEn: string;
  scopeFa: string; scopeEn: string; descriptionFa: string; descriptionEn: string;
};
const emptyForm = (): Form => ({
  titleFa: '', titleEn: '', code: '', issuerReference: '',
  issuedAt: '', expiresAt: '', active: true, sortOrder: '0',
  documentId: '', documentPreview: '',
  issuerFa: '', issuerEn: '', statusFa: '', statusEn: '',
  scopeFa: '', scopeEn: '', descriptionFa: '', descriptionEn: '',
});

export default function CertificationsPage() {
  const [items, setItems] = useState<any[]>([]);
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
      const response = await fetch(`${BASE_PATH}/api/admin/certifications`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری گواهینامه‌ها انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری گواهینامه‌ها انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => items.filter((item) => !query.trim() || `${getText(item.texts, 'title', 'fa')} ${getText(item.texts, 'title', 'en')} ${item.code || ''} ${item.issuerReference || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [items, query]);

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      titleFa: fa.title || '', titleEn: en.title || '',
      code: item.code || '', issuerReference: item.issuerReference || '',
      issuedAt: dateInputValue(item.issuedAt), expiresAt: dateInputValue(item.expiresAt),
      active: item.active !== false, sortOrder: String(item.sortOrder ?? 0),
      documentId: item.documentId || '', documentPreview: item.document?.publicUrl || '',
      issuerFa: fa.issuer || '', issuerEn: en.issuer || '',
      statusFa: fa.status || '', statusEn: en.status || '',
      scopeFa: fa.scope || '', scopeEn: en.scope || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.titleFa.trim()) { setError('عنوان فارسی گواهینامه الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { id: editing.id } : {}),
        issuedAt: form.issuedAt || null, expiresAt: form.expiresAt || null,
        sortOrder: Number(form.sortOrder) || 0,
      };
      delete (payload as Record<string, unknown>).documentPreview;
      const response = await fetch(`${BASE_PATH}/api/admin/certifications`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره گواهینامه انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات گواهینامه ذخیره شد.' : 'گواهینامه جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره گواهینامه انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/certifications`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف گواهینامه انجام نشد.');
      setDeleteTarget(null); setNotice('گواهینامه حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف گواهینامه انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="گواهینامه‌ها و استانداردها"
        description="گواهینامه‌ها، ممیزی‌ها، دامنه اعتبار، تاریخ‌ها و فایل مدرک را مدیریت کنید."
        icon={<Award className="size-6" />}
        actions={<AddButton onClick={openCreate}>گواهینامه جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در گواهینامه‌ها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری گواهینامه‌ها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Award className="size-6" />}
            title="گواهینامه‌ای پیدا نشد"
            description="گواهینامه‌ها و استانداردهای شرکت را اضافه کنید."
            action={<AddButton onClick={openCreate}>گواهینامه جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>عنوان</TableCell>
                  <TableCell isHeader className={tableHeadClass}>صادرکننده</TableCell>
                  <TableCell isHeader className={tableHeadClass}>کد</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تاریخ صدور</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                          {item.document?.publicUrl && item.document?.mimeType?.startsWith('image/') ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={resolveAssetUrl(item.document.publicUrl)} alt={getText(item.texts, 'title', 'fa')} className="h-full w-full object-cover" />
                          ) : (
                            <Award className="size-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800 dark:text-white/90">{getText(item.texts, 'title', 'fa') || '—'}</p>
                          <p className="text-xs text-gray-400" dir="ltr">{getText(item.texts, 'title', 'en')}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>{getText(item.texts, 'issuer', 'fa') || item.issuerReference || '—'}</TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{item.code || '—'}</TableCell>
                    <TableCell className={tableCellClass}>{formatDateFa(item.issuedAt)}</TableCell>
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
        title={editing ? 'ویرایش گواهینامه' : 'افزودن گواهینامه'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن گواهینامه'}
        saving={saving}
        error={error}
        size="xl"
      >
        <FieldGrid cols={2}>
          <TextField label="عنوان فارسی" required value={form.titleFa} onChange={(value) => setForm({ ...form, titleFa: value })} />
          <TextField label="عنوان انگلیسی" dir="ltr" value={form.titleEn} onChange={(value) => setForm({ ...form, titleEn: value })} />
          <TextField label="کد گواهینامه" dir="ltr" value={form.code} onChange={(value) => setForm({ ...form, code: value })} />
          <TextField label="مرجع صادرکننده" dir="ltr" value={form.issuerReference} onChange={(value) => setForm({ ...form, issuerReference: value })} />
          <TextField label="صادرکننده (فارسی)" value={form.issuerFa} onChange={(value) => setForm({ ...form, issuerFa: value })} />
          <TextField label="Issuer (English)" dir="ltr" value={form.issuerEn} onChange={(value) => setForm({ ...form, issuerEn: value })} />
          <TextField label="تاریخ صدور" type="date" dir="ltr" value={form.issuedAt} onChange={(value) => setForm({ ...form, issuedAt: value })} />
          <TextField label="تاریخ انقضا" type="date" dir="ltr" value={form.expiresAt} onChange={(value) => setForm({ ...form, expiresAt: value })} />
          <TextField label="وضعیت اعتبار (فارسی)" value={form.statusFa} onChange={(value) => setForm({ ...form, statusFa: value })} placeholder="معتبر" />
          <TextField label="Status (English)" dir="ltr" value={form.statusEn} onChange={(value) => setForm({ ...form, statusEn: value })} />
          <TextField label="دامنه اعتبار (فارسی)" value={form.scopeFa} onChange={(value) => setForm({ ...form, scopeFa: value })} />
          <TextField label="Scope (English)" dir="ltr" value={form.scopeEn} onChange={(value) => setForm({ ...form, scopeEn: value })} />
        </FieldGrid>
        <FieldGrid cols={2}>
          <RichTextEditor label="توضیح فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
          <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
        </FieldGrid>
        <FormSection title="فایل مدرک">
          <MediaUploadField
            label="فایل گواهینامه (PDF یا تصویر)"
            variant="document"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            mediaId={form.documentId}
            previewUrl={form.documentPreview}
            hint="PDF، JPG، PNG یا WebP"
            onChange={({ id, url }) => setForm({ ...form, documentId: id, documentPreview: url })}
          />
        </FormSection>
        <FieldGrid cols={2}>
          <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
          <SwitchField label="نمایش در وب‌سایت" checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} />
        </FieldGrid>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف گواهینامه؟"
        description={deleteTarget ? `گواهینامه «${getText(deleteTarget.texts, 'title', 'fa')}» حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
