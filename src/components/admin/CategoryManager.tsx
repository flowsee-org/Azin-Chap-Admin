'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderTree, Layers, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH } from '@/lib/assets';
import { getLocalized, getText } from '@/lib/admin-format';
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
import { FieldGrid, SwitchField, TextField } from '@/components/admin/FormFields';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type CategoryForm = {
  nameFa: string; nameEn: string; slug: string; descriptionFa: string; descriptionEn: string;
  sortOrder: string; active: boolean;
};

const emptyForm = (): CategoryForm => ({
  nameFa: '', nameEn: '', slug: '', descriptionFa: '', descriptionEn: '', sortOrder: '0', active: true,
});

export function CategoryManager({
  kind,
  title,
  description,
  icon,
}: {
  kind: 'product' | 'article';
  title: string;
  description: string;
  icon?: React.ReactNode;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const listKey = kind === 'product' ? 'productCategories' : 'articleCategories';
  const countKey = kind === 'product' ? 'products' : 'articles';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/categories`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'بارگذاری دسته‌بندی‌ها انجام نشد.');
      setItems(data[listKey] || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری دسته‌بندی‌ها انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, [listKey]);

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

  const openCreate = () => {
    setEditing(null); setError('');
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      nameFa: fa.name || '', nameEn: en.name || '', slug: item.slug || '',
      descriptionFa: fa.description || '', descriptionEn: en.description || '',
      sortOrder: String(item.sortOrder ?? 0), active: item.active !== false,
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.nameFa.trim() && !form.nameEn.trim()) { setError('نام دسته‌بندی را وارد کنید.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        kind,
        ...(editing ? { id: editing.id } : {}),
        nameFa: form.nameFa, nameEn: form.nameEn, slug: form.slug,
        descriptionFa: form.descriptionFa, descriptionEn: form.descriptionEn,
        sortOrder: Number(form.sortOrder) || 0,
        ...(kind === 'product' ? { active: form.active } : {}),
      };
      const response = await fetch(`${BASE_PATH}/api/admin/categories`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره دسته‌بندی انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات دسته‌بندی ذخیره شد.' : 'دسته‌بندی جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره دسته‌بندی انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/categories`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف دسته‌بندی انجام نشد.');
      setDeleteTarget(null);
      setNotice('دسته‌بندی حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف دسته‌بندی انجام نشد.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        icon={icon || <FolderTree className="size-6" />}
        actions={<AddButton onClick={openCreate}>دسته‌بندی جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در دسته‌بندی‌ها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری دسته‌بندی‌ها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Layers className="size-6" />}
            title="دسته‌بندی‌ای پیدا نشد"
            description="دسته‌بندی جدیدی اضافه کنید تا بتوانید موارد را در آن دسته‌بندی کنید."
            action={<AddButton onClick={openCreate}>دسته‌بندی جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>نام فارسی</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نام انگلیسی</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نامک</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تعداد موارد</TableCell>
                  {kind === 'product' ? <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell> : null}
                  <TableCell isHeader className={tableHeadClass}>ترتیب</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>{getText(item.texts, 'name', 'fa') || '—'}</TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{getText(item.texts, 'name', 'en') || '—'}</TableCell>
                    <TableCell className={tableCellClass} dir="ltr">{item.slug}</TableCell>
                    <TableCell className={tableCellClass}>{Number(item._count?.[countKey] || 0).toLocaleString('fa-IR')}</TableCell>
                    {kind === 'product' ? (
                      <TableCell className={tableCellClass}>
                        <Badge color={item.active ? 'success' : 'gray'} size="sm">{item.active ? 'فعال' : 'غیرفعال'}</Badge>
                      </TableCell>
                    ) : null}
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
        title={editing ? `ویرایش ${title}` : `افزودن ${title}`}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن دسته‌بندی'}
        saving={saving}
        error={error}
        size="lg"
      >
        <FieldGrid cols={2}>
          <TextField label="نام فارسی" required value={form.nameFa} onChange={(value) => setForm({ ...form, nameFa: value })} />
          <TextField label="نام انگلیسی" dir="ltr" value={form.nameEn} onChange={(value) => setForm({ ...form, nameEn: value })} />
          <TextField label="نامک (Slug)" dir="ltr" hint="در صورت خالی ماندن از نام ساخته می‌شود." value={form.slug} onChange={(value) => setForm({ ...form, slug: value })} />
          <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
        </FieldGrid>
        <FieldGrid cols={2}>
          <RichTextEditor label="توضیح فارسی" value={form.descriptionFa} onChange={(value) => setForm({ ...form, descriptionFa: value })} />
          <RichTextEditor label="Description (English)" dir="ltr" value={form.descriptionEn} onChange={(value) => setForm({ ...form, descriptionEn: value })} />
        </FieldGrid>
        {kind === 'product' ? (
          <SwitchField label="دسته‌بندی فعال" description="دسته‌بندی‌های غیرفعال در فیلترهای وب‌سایت نمایش داده نمی‌شوند." checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} />
        ) : null}
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف دسته‌بندی؟"
        description={deleteTarget ? `دسته‌بندی «${getText(deleteTarget.texts, 'name', 'fa')}» حذف می‌شود. در صورت داشتن مورد، ابتدا آن‌ها را منتقل کنید.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
