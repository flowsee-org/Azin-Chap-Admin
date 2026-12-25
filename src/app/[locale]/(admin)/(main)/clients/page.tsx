'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Handshake } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import { FieldGrid, FormSection, SwitchField, TextField } from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { MediaUploadField } from '@/components/admin/MediaUploadField';

type Form = {
  name: string; websiteUrl: string; logoId: string; logoPreview: string;
  industryFa: string; industryEn: string; descriptionFa: string; descriptionEn: string;
  featured: boolean; active: boolean; sortOrder: string;
};
const emptyForm = (): Form => ({
  name: '', websiteUrl: '', logoId: '', logoPreview: '',
  industryFa: '', industryEn: '', descriptionFa: '', descriptionEn: '',
  featured: false, active: true, sortOrder: '0',
});

export default function ClientsPage() {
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
      const response = await fetch(`${BASE_PATH}/api/admin/content?type=clients`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری مشتریان انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری مشتریان انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => items.filter((item) => !query.trim() || `${item.name} ${item.industryFa || ''} ${item.industryEn || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [items, query]);

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    setForm({
      name: item.name || '', websiteUrl: item.websiteUrl || '',
      logoId: item.logoId || '', logoPreview: item.logo?.publicUrl || '',
      industryFa: item.industryFa || '', industryEn: item.industryEn || '',
      descriptionFa: item.descriptionFa || '', descriptionEn: item.descriptionEn || '',
      featured: Boolean(item.featured), active: item.active !== false,
      sortOrder: String(item.sortOrder ?? 0),
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) { setError('نام مشتری الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        type: 'client',
        ...(editing ? { id: editing.id } : {}),
        name: form.name, websiteUrl: form.websiteUrl, logoId: form.logoId,
        industryFa: form.industryFa, industryEn: form.industryEn,
        descriptionFa: form.descriptionFa, descriptionEn: form.descriptionEn,
        featured: form.featured, active: form.active, sortOrder: Number(form.sortOrder) || 0,
      };
      const response = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره مشتری انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات مشتری ذخیره شد.' : 'مشتری جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره مشتری انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'client', id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف مشتری انجام نشد.');
      setDeleteTarget(null); setNotice('مشتری حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف مشتری انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="مشتریان و برندها"
        description="لوگو، صنعت، توضیحات و اطلاعات مشتریان را مدیریت کنید. مشتریان در نمونه‌کارها و نظرات قابل ارجاع هستند."
        icon={<Handshake className="size-6" />}
        actions={<AddButton onClick={openCreate}>مشتری جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در مشتریان…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری مشتریان…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Building2 className="size-6" />}
            title="مشتری‌ای پیدا نشد"
            description="مشتریان و برندهای همکار را اضافه کنید تا در بخش نمونه‌کارها و برندها نمایش داده شوند."
            action={<AddButton onClick={openCreate}>مشتری جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>لوگو</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نام مشتری</TableCell>
                  <TableCell isHeader className={tableHeadClass}>صنعت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>ترتیب</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="grid h-11 w-16 place-items-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                        {item.logo?.publicUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={resolveAssetUrl(item.logo.publicUrl)} alt={item.name} className="h-full w-full object-contain p-1" />
                        ) : (
                          <Building2 className="size-4 text-gray-400" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <span className="font-medium text-gray-800 dark:text-white/90">{item.name}</span>
                      {item.featured ? <Badge color="primary" size="sm" className="ms-2">ویژه</Badge> : null}
                    </TableCell>
                    <TableCell className={tableCellClass}>{item.industryFa || item.industryEn || '—'}</TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={item.active !== false ? 'success' : 'gray'} size="sm">{item.active !== false ? 'فعال' : 'غیرفعال'}</Badge>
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
        title={editing ? 'ویرایش مشتری' : 'افزودن مشتری'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن مشتری'}
        saving={saving}
        error={error}
      >
        <FieldGrid cols={2}>
          <TextField label="نام مشتری" required value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <TextField label="وب‌سایت" dir="ltr" value={form.websiteUrl} onChange={(value) => setForm({ ...form, websiteUrl: value })} placeholder="https://example.com" />
          <TextField label="صنعت (فارسی)" value={form.industryFa} onChange={(value) => setForm({ ...form, industryFa: value })} />
          <TextField label="Industry (English)" dir="ltr" value={form.industryEn} onChange={(value) => setForm({ ...form, industryEn: value })} />
        </FieldGrid>
        <FieldGrid cols={2}>
          <RichTextEditor label="توضیح فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
          <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
        </FieldGrid>
        <FormSection title="لوگوی مشتری">
          <MediaUploadField
            label="لوگو"
            mediaId={form.logoId}
            previewUrl={form.logoPreview}
            onChange={({ id, url }) => setForm({ ...form, logoId: id, logoPreview: url })}
          />
        </FormSection>
        <FieldGrid cols={2}>
          <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
          <div className="space-y-3">
            <SwitchField label="مشتری ویژه" checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
            <SwitchField label="نمایش در وب‌سایت" checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} />
          </div>
        </FieldGrid>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف مشتری؟"
        description={deleteTarget ? `مشتری «${deleteTarget.name}» حذف می‌شود و ارتباط آن با نمونه‌کارها و نظرات برداشته می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
