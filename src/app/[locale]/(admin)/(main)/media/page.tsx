'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink, FileImage, FileText, Film, Image as ImageIcon, LoaderCircle, Pencil, Trash2, Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { formatBytes, formatDateTimeFa } from '@/lib/admin-format';
import {
  ConfirmDialog,
  EmptyBlock,
  FormDialog,
  LoadingBlock,
  Notice,
  PageHeader,
  RowActions,
  SearchInput,
} from '@/components/admin/AdminKit';
import { FieldGrid, TextAreaField, TextField } from '@/components/admin/FormFields';
import { errorMessage, MEDIA_ACCEPT, uploadMedia } from '@/lib/media-client';

type MediaItem = {
  id: string;
  type: string;
  storageKey?: string;
  publicUrl?: string | null;
  originalName?: string | null;
  mimeType?: string | null;
  fileSize?: string | number | null;
  width?: number | null;
  height?: number | null;
  altFa?: string | null;
  altEn?: string | null;
  captionFa?: string | null;
  captionEn?: string | null;
  createdAt?: string;
  uploadedBy?: { name?: string | null; email?: string | null } | null;
};

type MetaForm = {
  originalName: string;
  altFa: string;
  altEn: string;
  captionFa: string;
  captionEn: string;
};

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'همه' },
  { value: 'IMAGE', label: 'تصاویر' },
  { value: 'DOCUMENT', label: 'اسناد' },
  { value: 'VIDEO', label: 'ویدیوها' },
  { value: 'OTHER', label: 'سایر' },
];

const TYPE_LABEL: Record<string, string> = {
  IMAGE: 'تصویر',
  DOCUMENT: 'سند',
  VIDEO: 'ویدیو',
  OTHER: 'سایر',
};

const emptyMeta = (): MetaForm => ({ originalName: '', altFa: '', altEn: '', captionFa: '', captionEn: '' });

export default function MediaPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [meta, setMeta] = useState<MetaForm>(emptyMeta);
  const [saving, setSaving] = useState(false);
  const [metaError, setMetaError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/media`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'بارگذاری کتابخانه رسانه انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری کتابخانه رسانه انجام نشد.');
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

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: items.length };
    for (const item of items) result[item.type] = (result[item.type] || 0) + 1;
    return result;
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (!needle) return true;
      return `${item.originalName || ''} ${item.altFa || ''} ${item.altEn || ''} ${item.captionFa || ''} ${item.storageKey || ''} ${item.mimeType || ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [items, typeFilter, query]);

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    let uploadedCount = 0;
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const prefix = files.length > 1
          ? `در حال بارگذاری ${(index + 1).toLocaleString('fa-IR')} از ${files.length.toLocaleString('fa-IR')}`
          : 'در حال بارگذاری';
        try {
          await uploadMedia(file, {
            onStage: (stage) => {
              setUploadProgress(stage === 'preparing' ? `در حال آماده‌سازی «${file.name}»…` : `${prefix}…`);
            },
            onProgress: (percent) => {
              setUploadProgress(`${prefix} — ${percent.toLocaleString('fa-IR')}٪`);
            },
          });
          uploadedCount += 1;
        } catch (fileError) {
          throw new Error(errorMessage(fileError, `بارگذاری «${file.name}» انجام نشد.`));
        }
      }
      setNotice(files.length > 1 ? `${files.length.toLocaleString('fa-IR')} فایل بارگذاری شد.` : 'فایل با موفقیت بارگذاری شد.');
      await load();
    } catch (uploadError) {
      const message = errorMessage(uploadError, 'بارگذاری فایل انجام نشد.');
      setError(uploadedCount > 0 ? `${uploadedCount.toLocaleString('fa-IR')} فایل بارگذاری شد، اما ${message}` : message);
      await load();
    } finally {
      setUploading(false);
      setUploadProgress('');
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const openEdit = (item: MediaItem) => {
    setEditing(item);
    setMetaError('');
    setMeta({
      originalName: item.originalName || '',
      altFa: item.altFa || '',
      altEn: item.altEn || '',
      captionFa: item.captionFa || '',
      captionEn: item.captionEn || '',
    });
  };

  const saveMeta = async () => {
    if (!editing) return;
    if (!meta.originalName.trim()) { setMetaError('نام فایل الزامی است.'); return; }
    setSaving(true);
    setMetaError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing.id, ...meta }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'ذخیره اطلاعات پرونده انجام نشد.');
      setEditing(null);
      setNotice('اطلاعات پرونده رسانه‌ای ذخیره شد.');
      await load();
    } catch (saveError) {
      setMetaError(saveError instanceof Error ? saveError.message : 'ذخیره اطلاعات پرونده انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/media`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'حذف پرونده انجام نشد.');
      setDeleteTarget(null);
      setNotice('پرونده از کتابخانه رسانه حذف شد.');
      await load();
    } catch (deleteError) {
      setDeleteTarget(null);
      setError(deleteError instanceof Error ? deleteError.message : 'حذف پرونده انجام نشد.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="کتابخانه رسانه"
        description="تصاویر، اسناد و ویدیوهای بارگذاری‌شده را مدیریت کنید؛ متن جایگزین و توضیح تصاویر برای سئو و دسترس‌پذیری مهم است."
        icon={<ImageIcon className="size-6" />}
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={MEDIA_ACCEPT}
              className="hidden"
              onChange={(event) => void upload(Array.from(event.target.files || []))}
            />
            <Button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
              {uploading ? uploadProgress || 'در حال بارگذاری…' : 'بارگذاری فایل'}
            </Button>
          </>
        }
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={typeFilter} onValueChange={setTypeFilter} className="w-full lg:w-auto">
            <TabsList variant="line" className="flex-wrap">
              {TYPE_OPTIONS.map((option) => (
                <TabsTrigger key={option.value} value={option.value}>
                  {option.label}
                  <span className="ms-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500 dark:bg-white/10 dark:text-gray-400">
                    {(counts[option.value] || 0).toLocaleString('fa-IR')}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="جست‌وجو در نام، متن جایگزین یا نوع فایل…"
            className="sm:max-w-sm"
          />
        </div>
        <p className="mt-3 text-xs text-gray-400">
          مجاز: JPG، PNG، WebP، AVIF، GIF، PDF، MP4 و WebM — حداکثر حجم هر فایل ۱۰۰ مگابایت.
        </p>
      </Card>

      {loading ? (
        <Card><LoadingBlock label="در حال بارگذاری کتابخانه رسانه…" /></Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyBlock
            icon={<FileImage className="size-6" />}
            title="فایلی پیدا نشد"
            description="فایل جدیدی بارگذاری کنید یا فیلترها و عبارت جست‌وجو را تغییر دهید."
            action={
              <Button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}>
                <Upload /> بارگذاری فایل
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const url = item.publicUrl ? resolveAssetUrl(item.publicUrl) : '';
            const isImage = item.type === 'IMAGE' && url;
            return (
              <Card key={item.id} className="gap-0 overflow-hidden p-0! sm:p-0!">
                <div className="relative h-44 overflow-hidden bg-gray-100 dark:bg-white/5">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={item.altFa || item.originalName || 'تصویر'} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400 dark:text-gray-500">
                      {item.type === 'VIDEO' ? <Film className="size-10" /> : <FileText className="size-10" />}
                      <span className="text-xs">{TYPE_LABEL[item.type] || item.type}</span>
                    </div>
                  )}
                  <span className="absolute start-2 top-2">
                    <Badge color={item.type === 'IMAGE' ? 'info' : item.type === 'VIDEO' ? 'warning' : 'gray'} size="sm">
                      {TYPE_LABEL[item.type] || item.type}
                    </Badge>
                  </span>
                </div>
                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-800 dark:text-white/90" title={item.originalName || ''} dir="ltr">
                        {item.originalName || 'بدون نام'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-gray-400" dir="ltr">{item.mimeType || '—'}</p>
                    </div>
                    <RowActions
                      onEdit={() => openEdit(item)}
                      onDelete={() => setDeleteTarget(item)}
                      extra={
                        url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                          >
                            <ExternalLink className="size-4" /> مشاهده فایل
                          </a>
                        ) : null
                      }
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>{formatBytes(item.fileSize)}</span>
                    {item.width && item.height ? (
                      <span dir="ltr">{item.width.toLocaleString('fa-IR')}×{item.height.toLocaleString('fa-IR')}</span>
                    ) : null}
                  </div>
                  {item.altFa ? (
                    <p className="line-clamp-2 rounded-lg bg-gray-50 px-2 py-1.5 text-xs leading-5 text-gray-600 dark:bg-white/5 dark:text-gray-300">
                      {item.altFa}
                    </p>
                  ) : (
                    <p className="text-xs text-amber-600 dark:text-amber-400">متن جایگزین ثبت نشده است.</p>
                  )}
                  <p className="text-[11px] text-gray-400">{formatDateTimeFa(item.createdAt)}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <FormDialog
        open={Boolean(editing)}
        onOpenChange={(next) => { if (!next) setEditing(null); }}
        title="ویرایش اطلاعات رسانه"
        description={editing ? 'نام فایل، متن جایگزین و توضیحات فارسی و انگلیسی را ویرایش کنید.' : undefined}
        onSubmit={saveMeta}
        submitLabel="ذخیره تغییرات"
        saving={saving}
        error={metaError}
        size="lg"
      >
        {editing ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
              <div className="grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-100 dark:bg-white/5">
                {editing.type === 'IMAGE' && editing.publicUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveAssetUrl(editing.publicUrl)} alt="" className="h-full w-full object-cover" />
                ) : (
                  <FileText className="size-6 text-gray-400" />
                )}
              </div>
              <div className="min-w-0 text-xs text-gray-500 dark:text-gray-400">
                <p className="truncate font-medium text-gray-700 dark:text-gray-200" dir="ltr">{editing.originalName || editing.id}</p>
                <p className="mt-1" dir="ltr">{editing.mimeType || '—'}</p>
                <p className="mt-0.5">{formatBytes(editing.fileSize)}{editing.width && editing.height ? ` · ${editing.width}×${editing.height}` : ''}</p>
              </div>
            </div>
            <TextField label="نام فایل" required dir="ltr" value={meta.originalName} onChange={(value) => setMeta({ ...meta, originalName: value })} />
            <FieldGrid cols={2}>
              <TextField label="متن جایگزین (فارسی)" value={meta.altFa} onChange={(value) => setMeta({ ...meta, altFa: value })} hint="برای صفحه‌خوان‌ها و سئو استفاده می‌شود." />
              <TextField label="Alt text (English)" dir="ltr" value={meta.altEn} onChange={(value) => setMeta({ ...meta, altEn: value })} />
            </FieldGrid>
            <FieldGrid cols={2}>
              <TextAreaField label="توضیح تصویر (فارسی)" rows={3} value={meta.captionFa} onChange={(value) => setMeta({ ...meta, captionFa: value })} />
              <TextAreaField label="Caption (English)" dir="ltr" rows={3} value={meta.captionEn} onChange={(value) => setMeta({ ...meta, captionEn: value })} />
            </FieldGrid>
          </div>
        ) : null}
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف پرونده رسانه؟"
        description={deleteTarget ? `فایل «${deleteTarget.originalName || deleteTarget.id}» از کتابخانه حذف می‌شود. اگر در محتوای سایت استفاده شده باشد، حذف انجام نمی‌شود.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
