'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Braces, Database, FileJson, Plus, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { BASE_PATH } from '@/lib/assets';
import { formatDateTimeFa } from '@/lib/admin-format';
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
import { TextField } from '@/components/admin/FormFields';

type SiteContentItem = {
  id: string;
  key: string;
  data: unknown;
  updatedAt?: string;
  createdAt?: string;
};

const KNOWN_KEYS: Record<string, { label: string; description: string }> = {
  'site-overrides': {
    label: 'بازنویسی محتوای سایت',
    description: 'مقادیر جایگزین برای متن‌های صفحات که به صورت ساختاریافته در بخش «محتوای سایت» مدیریت می‌شوند.',
  },
};

const keyLabel = (key: string) => KNOWN_KEYS[key]?.label || key;

function stringifyData(data: unknown) {
  try {
    return JSON.stringify(data ?? {}, null, 2);
  } catch {
    return '{}';
  }
}

function summarizeData(data: unknown) {
  if (data === null || data === undefined) return '—';
  if (typeof data !== 'object') return String(data);
  const keys = Object.keys(data as Record<string, unknown>);
  if (keys.length === 0) return 'شیء خالی';
  return `${keys.length.toLocaleString('fa-IR')} کلید: ${keys.slice(0, 4).join('، ')}${keys.length > 4 ? '…' : ''}`;
}

export default function SiteContentPage() {
  const [items, setItems] = useState<SiteContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SiteContentItem | null>(null);
  const [key, setKey] = useState('');
  const [jsonText, setJsonText] = useState('{}');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SiteContentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/site-content`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'بارگذاری محتوای کلیدی سایت انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری محتوای کلیدی سایت انجام نشد.');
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

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const needle = query.trim().toLowerCase();
    return items.filter((item) => `${item.key} ${keyLabel(item.key)} ${summarizeData(item.data)}`.toLowerCase().includes(needle));
  }, [items, query]);

  const parsed = useMemo(() => {
    try {
      return { value: JSON.parse(jsonText) as unknown, error: '' };
    } catch (parseError) {
      return { value: null as unknown, error: parseError instanceof Error ? parseError.message : 'JSON نامعتبر است.' };
    }
  }, [jsonText]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setKey('');
    setJsonText('{\n  \n}');
    setOpen(true);
  };

  const openEdit = (item: SiteContentItem) => {
    setEditing(item);
    setError('');
    setKey(item.key);
    setJsonText(stringifyData(item.data));
    setOpen(true);
  };

  const formatJson = () => {
    if (parsed.error) {
      setError('ابتدا خطای JSON را برطرف کنید.');
      return;
    }
    setJsonText(JSON.stringify(parsed.value, null, 2));
    setError('');
  };

  const save = async () => {
    const cleanKey = key.trim();
    if (!cleanKey) { setError('کلید محتوا الزامی است.'); return; }
    if (!/^[a-z0-9][a-z0-9-_]*$/i.test(cleanKey)) {
      setError('کلید فقط می‌تواند شامل حروف لاتین، عدد، خط تیره و زیرخط باشد.');
      return;
    }
    if (parsed.error) { setError(`JSON نامعتبر است: ${parsed.error}`); return; }
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/site-content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: cleanKey, data: parsed.value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'ذخیره محتوای سایت انجام نشد.');
      setOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات محتوای کلیدی ذخیره شد.' : 'کلید محتوای جدید ذخیره شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره محتوای سایت انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`${BASE_PATH}/api/admin/site-content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: deleteTarget.key }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'حذف محتوای سایت انجام نشد.');
      setDeleteTarget(null);
      setNotice('کلید محتوای انتخاب‌شده حذف شد.');
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'حذف محتوای سایت انجام نشد.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="محتوای کلیدی سایت"
        description="داده‌های ساختاریافته ذخیره‌شده در جدول SiteContent را مشاهده و ویرایش کنید. برای متن‌های صفحات از منوی «محتوای سایت» استفاده کنید."
        icon={<Database className="size-6" />}
        actions={<AddButton onClick={openCreate}>کلید جدید</AddButton>}
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <Notice type="info" title="راهنمای ویرایش">
        هر رکورد یک شیء JSON با کلید مشخص است. برای بیشتر متن‌های سایت از بخش «محتوای سایت» استفاده کنید؛ این صفحه برای داده‌ها و بازنویسی‌های پیشرفته در نظر گرفته شده است.
      </Notice>

      <TableCard>
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو در کلیدها…" />
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری محتوای کلیدی…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<FileJson className="size-6" />}
            title="رکوردی پیدا نشد"
            description="هنوز محتوای کلیدی با این مشخصات ذخیره نشده است."
            action={<AddButton onClick={openCreate}>کلید جدید</AddButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>کلید</TableCell>
                  <TableCell isHeader className={tableHeadClass}>خلاصه داده</TableCell>
                  <TableCell isHeader className={tableHeadClass}>آخرین ویرایش</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-2">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                          <Braces className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-800 dark:text-white/90" dir="ltr">{item.key}</p>
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                            {KNOWN_KEYS[item.key]?.label || 'کلید سفارشی'}
                          </p>
                        </div>
                        {KNOWN_KEYS[item.key] ? <Badge color="primary" size="sm">شناخته‌شده</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <p className="text-gray-600 dark:text-gray-300">{summarizeData(item.data)}</p>
                      {KNOWN_KEYS[item.key]?.description ? (
                        <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">{KNOWN_KEYS[item.key].description}</p>
                      ) : null}
                    </TableCell>
                    <TableCell className={tableCellClass}>{formatDateTimeFa(item.updatedAt || item.createdAt)}</TableCell>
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
        title={editing ? 'ویرایش محتوای کلیدی' : 'افزودن کلید محتوا'}
        description={editing ? `کلید «${editing.key}» را ویرایش می‌کنید.` : 'یک کلید لاتین و داده JSON معتبر وارد کنید.'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'ذخیره کلید'}
        saving={saving}
        error={error}
        size="lg"
        footerExtra={
          <Button type="button" variant="outline" size="sm" onClick={formatJson}>
            <Sparkles /> قالب‌بندی JSON
          </Button>
        }
      >
        <div className="space-y-4">
          <TextField
            label="کلید محتوا"
            required
            dir="ltr"
            value={key}
            disabled={Boolean(editing)}
            onChange={(value) => setKey(value)}
            placeholder="site-overrides"
            hint={editing ? 'کلید پس از ایجاد قابل تغییر نیست.' : 'فقط حروف لاتین، عدد، خط تیره و زیرخط.'}
          />
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-300">داده JSON</label>
            <Textarea
              dir="ltr"
              rows={14}
              value={jsonText}
              onChange={(event) => setJsonText(event.target.value)}
              className="font-mono text-xs leading-6"
              spellCheck={false}
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              {parsed.error ? (
                <span className="text-red-500">JSON نامعتبر: {parsed.error}</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400">JSON معتبر است.</span>
              )}
              <span className="text-gray-400">{jsonText.length.toLocaleString('fa-IR')} کاراکتر</span>
            </div>
          </div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف محتوای کلیدی؟"
        description={deleteTarget ? `کلید «${deleteTarget.key}» و داده‌های آن حذف می‌شود. این عمل قابل بازگشت نیست.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
