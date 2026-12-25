'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareQuote, Quote } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH } from '@/lib/assets';
import { getLocalized, getText } from '@/lib/admin-format';
import {
  AddButton, ConfirmDialog, EmptyBlock, FormDialog, LoadingBlock, Notice, PageHeader,
  RowActions, SearchInput, TableCard, tableCellClass, tableHeadClass, tableRowClass,
} from '@/components/admin/AdminKit';
import { FieldGrid, FormSection, SelectField, SwitchField, TextAreaField, TextField } from '@/components/admin/FormFields';

type Form = {
  authorName: string; authorTitleFa: string; authorTitleEn: string; rating: string;
  featured: boolean; published: boolean; sortOrder: string; clientId: string;
  quoteFa: string; quoteEn: string;
};
const emptyForm = (): Form => ({
  authorName: '', authorTitleFa: '', authorTitleEn: '', rating: 'NONE',
  featured: false, published: false, sortOrder: '0', clientId: '',
  quoteFa: '', quoteEn: '',
});
const RATING_OPTIONS = [
  { value: 'NONE', label: 'بدون امتیاز' },
  { value: '5', label: '۵ از ۵' },
  { value: '4', label: '۴ از ۵' },
  { value: '3', label: '۳ از ۵' },
  { value: '2', label: '۲ از ۵' },
  { value: '1', label: '۱ از ۵' },
];

export default function TestimonialsPage() {
  const [items, setItems] = useState<any[]>([]);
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
      const [testimonialsRes, clientsRes] = await Promise.all([
        fetch(`${BASE_PATH}/api/admin/testimonials`, { cache: 'no-store' }),
        fetch(`${BASE_PATH}/api/admin/content?type=clients`, { cache: 'no-store' }),
      ]);
      const testimonialsData = await testimonialsRes.json();
      const clientsData = await clientsRes.json();
      if (!testimonialsRes.ok) throw new Error(testimonialsData?.error || 'بارگذاری نظرات مشتریان انجام نشد.');
      setItems(testimonialsData.items || []);
      setClients(clientsRes.ok ? clientsData.items || [] : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری نظرات مشتریان انجام نشد.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => items.filter((item) => !query.trim() || `${item.authorName} ${getText(item.texts, 'quote', 'fa')}`.toLowerCase().includes(query.trim().toLowerCase())), [items, query]);

  const clientOptions = clients.map((client) => ({ value: client.id, label: client.name }));

  const openCreate = () => { setEditing(null); setError(''); setForm(emptyForm()); setOpen(true); };
  const openEdit = (item: any) => {
    setEditing(item); setError('');
    const fa = getLocalized(item.texts, 'fa') || {};
    const en = getLocalized(item.texts, 'en') || {};
    setForm({
      authorName: item.authorName || '', authorTitleFa: item.authorTitleFa || '',
      authorTitleEn: item.authorTitleEn || '',
      rating: item.rating ? String(item.rating) : 'NONE',
      featured: Boolean(item.featured), published: Boolean(item.published),
      sortOrder: String(item.sortOrder ?? 0), clientId: item.clientId || '',
      quoteFa: fa.quote || '', quoteEn: en.quote || '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.authorName.trim()) { setError('نام نویسنده الزامی است.'); return; }
    if (!form.quoteFa.trim()) { setError('متن نظر فارسی الزامی است.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        ...form,
        ...(editing ? { id: editing.id } : {}),
        rating: form.rating === 'NONE' ? null : Number(form.rating),
        sortOrder: Number(form.sortOrder) || 0,
        clientId: form.clientId || null,
      };
      const response = await fetch(`${BASE_PATH}/api/admin/testimonials`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره نظر مشتری انجام نشد.');
      setOpen(false); setEditing(null);
      setNotice(editing ? 'تغییرات نظر مشتری ذخیره شد.' : 'نظر مشتری جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره نظر مشتری انجام نشد.');
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/testimonials`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف نظر مشتری انجام نشد.');
      setDeleteTarget(null); setNotice('نظر مشتری حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف نظر مشتری انجام نشد.');
      setDeleteTarget(null);
    } finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="نظرات مشتریان"
        description="نقل‌قول‌ها، امتیاز، سمت نویسنده، ارتباط با مشتری و وضعیت نمایش در وب‌سایت را مدیریت کنید."
        icon={<MessageSquareQuote className="size-6" />}
        actions={<AddButton onClick={openCreate}>نظر جدید</AddButton>}
      />
      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در نظرات…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری نظرات…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Quote className="size-6" />}
            title="نظری پیدا نشد"
            description="نظرات رضایت مشتریان را اضافه کنید تا در وب‌سایت نمایش داده شود."
            action={<AddButton onClick={openCreate}>نظر جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>نویسنده</TableCell>
                  <TableCell isHeader className={tableHeadClass}>متن نظر</TableCell>
                  <TableCell isHeader className={tableHeadClass}>امتیاز</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نمایش</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <p className="font-medium text-gray-800 dark:text-white/90">{item.authorName}</p>
                      <p className="mt-0.5 text-xs text-gray-400">{item.authorTitleFa || item.authorTitleEn || item.client?.name || '—'}</p>
                    </TableCell>
                    <TableCell className={`${tableCellClass} max-w-md`}>
                      <p className="line-clamp-2 text-gray-600 dark:text-gray-300">{getText(item.texts, 'quote', 'fa') || '—'}</p>
                    </TableCell>
                    <TableCell className={tableCellClass}>{item.rating ? `${Number(item.rating).toLocaleString('fa-IR')} از ۵` : '—'}</TableCell>
                    <TableCell className={tableCellClass}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge color={item.published ? 'success' : 'gray'} size="sm">{item.published ? 'منتشر شده' : 'پیش‌نویس'}</Badge>
                        {item.featured ? <Badge color="primary" size="sm">ویژه</Badge> : null}
                      </div>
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
        title={editing ? 'ویرایش نظر مشتری' : 'افزودن نظر مشتری'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن نظر'}
        saving={saving}
        error={error}
        size="lg"
      >
        <FieldGrid cols={2}>
          <TextField label="نام نویسنده" required value={form.authorName} onChange={(value) => setForm({ ...form, authorName: value })} />
          <SelectField label="مشتری مرتبط" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={clientOptions} placeholder="بدون مشتری مرتبط" />
          <TextField label="سمت نویسنده (فارسی)" value={form.authorTitleFa} onChange={(value) => setForm({ ...form, authorTitleFa: value })} />
          <TextField label="Author title (English)" dir="ltr" value={form.authorTitleEn} onChange={(value) => setForm({ ...form, authorTitleEn: value })} />
          <SelectField label="امتیاز" value={form.rating} onChange={(value) => setForm({ ...form, rating: value })} options={RATING_OPTIONS} />
          <TextField label="ترتیب نمایش" type="number" min={0} dir="ltr" value={form.sortOrder} onChange={(value) => setForm({ ...form, sortOrder: value })} />
        </FieldGrid>
        <FieldGrid cols={2}>
          <TextAreaField label="متن نظر (فارسی)" required rows={4} value={form.quoteFa} onChange={(value) => setForm({ ...form, quoteFa: value })} />
          <TextAreaField label="Quote (English)" dir="ltr" rows={4} value={form.quoteEn} onChange={(value) => setForm({ ...form, quoteEn: value })} />
        </FieldGrid>
        <FormSection title="نمایش">
          <FieldGrid cols={2}>
            <SwitchField label="نظر ویژه" checked={form.featured} onChange={(checked) => setForm({ ...form, featured: checked })} />
            <SwitchField label="نمایش در وب‌سایت" description="نظرات منتشرنشده در وب‌سایت نمایش داده نمی‌شوند." checked={form.published} onChange={(checked) => setForm({ ...form, published: checked })} />
          </FieldGrid>
        </FormSection>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف نظر مشتری؟"
        description={deleteTarget ? `نظر «${deleteTarget.authorName}» حذف می‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
