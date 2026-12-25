'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH } from '@/lib/assets';
import { getLocalized, getText } from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import { FieldGrid, TextField } from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type Form = { nameFa: string; nameEn: string; slug: string; descriptionFa: string; descriptionEn: string };
const emptyForm = (): Form => ({ nameFa: '', nameEn: '', slug: '', descriptionFa: '', descriptionEn: '' });

export default function FinishingOptionsPage() {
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
      const response = await fetch(`${BASE_PATH}/api/admin/finishing-options`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری گزینه‌های تکمیل انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری گزینه‌های تکمیل انجام نشد.');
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
    if (!query.trim()) return true;
    return `${getText(item.texts, 'name', 'fa')} ${getText(item.texts, 'name', 'en')} ${item.slug || ''}`.toLowerCase().includes(query.trim().toLowerCase());
  }), [items, query]);

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({ nameFa: fa.name || '', nameEn: en.name || '', slug: item.slug || '', descriptionFa: fa.description || '', descriptionEn: en.description || '' });
    setOpen(true);
  };

  const save = async () => {
    if (!form.nameFa.trim() && !form.nameEn.trim()) { setError('نام گزینه تکمیل را وارد کنید.'); return; }
    setSaving(true); setError('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/finishing-options`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, ...(editing ? { id: editing.id } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره گزینه تکمیل انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات گزینه تکمیل ذخیره شد.' : 'گزینه تکمیل جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره گزینه تکمیل انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/finishing-options`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف گزینه تکمیل انجام نشد.');
      setDeleteTarget(null); setNotice('گزینه تکمیل حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف گزینه تکمیل انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="گزینه‌های تکمیل و پس‌ازچاپ"
        description="گزینه‌هایی مانند سلفون، روکش، برجسته‌کاری و … را تعریف کنید تا در محصولات قابل انتخاب باشند."
        icon={<Sparkles className="size-6" />}
        actions={<AddButton onClick={openCreate}>گزینه تکمیل جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در گزینه‌ها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری گزینه‌ها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Sparkles className="size-6" />}
            title="گزینه تکمیلی پیدا نشد"
            description="گزینه‌های تکمیل را تعریف کنید و سپس از فرم محصولات به آن‌ها متصل کنید."
            action={<AddButton onClick={openCreate}>گزینه تکمیل جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>نام فارسی</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نام انگلیسی</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نامک</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تعداد محصولات</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>{getText(item.texts, 'name', 'fa') || '—'}</TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{getText(item.texts, 'name', 'en') || '—'}</TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{item.slug}</TableCell>
                    <TableCell className={tableCellClass}>{Number(item._count?.products || 0).toLocaleString('fa-IR')}</TableCell>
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
        title={editing ? 'ویرایش گزینه تکمیل' : 'افزودن گزینه تکمیل'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن گزینه'}
        saving={saving}
        error={error}
        size="lg"
      >
        <FieldGrid cols={2}>
          <TextField label="نام فارسی" required value={form.nameFa} onChange={(value) => setForm({ ...form, nameFa: value })} />
          <TextField label="نام انگلیسی" dir="ltr" value={form.nameEn} onChange={(value) => setForm({ ...form, nameEn: value })} />
        </FieldGrid>
        <TextField label="نامک (Slug)" dir="ltr" value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
        <FieldGrid cols={2}>
          <RichTextEditor label="توضیح فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
          <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
        </FieldGrid>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف گزینه تکمیل؟"
        description={deleteTarget ? `گزینه «${getText(deleteTarget.texts, 'name', 'fa')}» از محصولات مرتبط نیز جدا می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
