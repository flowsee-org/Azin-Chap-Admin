'use client';

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resolveAssetUrl } from '@/lib/assets';
import { IMAGE_ACCEPT, IMAGE_HINT } from '@/lib/media-client';
import { useMediaUpload } from '@/components/admin/useMediaUpload';
import { UploadProgress } from '@/components/admin/UploadProgress';
import { cn } from '@/utils';

export type GalleryImageRow = {
  mediaId: string;
  publicUrl: string;
  altFa: string;
  altEn: string;
};

export function AltGalleryField({
  label,
  hint,
  rows,
  onChange,
  max = 100,
}: {
  label: string;
  hint?: string;
  rows: GalleryImageRow[];
  onChange: (next: GalleryImageRow[]) => void;
  max?: number;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, stage, percent, busy, error, setError } = useMediaUpload();
  const [progressInfo, setProgressInfo] = useState<{ index: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const uploadFiles = async (incoming: File[]) => {
    if (!incoming.length) return;
    const remaining = max - rows.length;
    if (remaining <= 0) {
      setError(`حداکثر ${max.toLocaleString('fa-IR')} تصویر قابل افزودن است.`);
      return;
    }
    const files = incoming.slice(0, remaining);
    const ignoredCount = incoming.length - files.length;
    const next = [...rows];
    let failed = false;

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      setProgressInfo({ index: index + 1, total: files.length });
      const media = await upload(file);
      if (!media) {
        failed = true;
        break;
      }
      next.push({
        mediaId: media.id,
        publicUrl: media.publicUrl,
        altFa: file.name ? file.name.replace(/\.[^.]+$/, '') : '',
        altEn: '',
      });
      onChange([...next]);
    }

    setProgressInfo(null);
    if (fileRef.current) fileRef.current.value = '';
    if (!failed && ignoredCount > 0) {
      setError(`فقط ${files.length.toLocaleString('fa-IR')} تصویر اول اضافه شد؛ حداکثر ${max.toLocaleString('fa-IR')} تصویر مجاز است.`);
    }
  };

  const update = (index: number, patch: Partial<GalleryImageRow>) => {
    onChange(rows.map((row, itemIndex) => (itemIndex === index ? { ...row, ...patch } : row)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const progressLabel =
    progressInfo && stage
      ? `در حال بارگذاری ${progressInfo.index.toLocaleString('fa-IR')} از ${progressInfo.total.toLocaleString('fa-IR')}${
          stage === 'uploading' && percent > 0 ? ` — ${percent.toLocaleString('fa-IR')}٪` : ''
        }`
      : undefined;

  return (
    <div className="space-y-2">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        {hint ? <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p> : null}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        className="hidden"
        onChange={(event) => void uploadFiles(Array.from(event.target.files || []))}
      />
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setDragging(false);
          if (busy) return;
          void uploadFiles(Array.from(event.dataTransfer.files || []));
        }}
        className={cn(
          'rounded-xl border border-dashed p-3 transition-colors',
          dragging
            ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-500/10'
            : 'border-gray-300 bg-gray-50/60 dark:border-gray-700 dark:bg-white/2',
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[11px] leading-5 text-gray-400 dark:text-gray-500">
            <Upload className="size-3.5" />
            تصاویر را اینجا رها کنید یا انتخاب کنید — {IMAGE_HINT}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={busy || rows.length >= max}
          >
            {busy ? <LoaderCircle className="animate-spin" /> : <Upload />}
            {busy ? 'در حال بارگذاری…' : `افزودن تصویر (${rows.length.toLocaleString('fa-IR')}/${max.toLocaleString('fa-IR')})`}
          </Button>
        </div>
        <UploadProgress stage={stage} percent={percent} label={progressLabel} />
      </div>

      {error ? <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p> : null}

      {rows.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-6 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          <ImageIcon className="size-4" /> هنوز تصویری به گالری اضافه نشده است.
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div
              key={`${row.mediaId}-${index}`}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3 sm:flex-row sm:items-center dark:border-gray-800"
            >
              <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveAssetUrl(row.publicUrl)}
                  alt={row.altFa || `تصویر ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <Input
                  value={row.altFa}
                  onChange={(event) => update(index, { altFa: event.target.value })}
                  placeholder="متن جایگزین فارسی (alt)"
                />
                <Input
                  dir="ltr"
                  value={row.altEn}
                  onChange={(event) => update(index, { altEn: event.target.value })}
                  placeholder="English alt text"
                />
              </div>
              <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="انتقال به بالا"
                >
                  <ChevronUp />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => move(index, 1)}
                  disabled={index === rows.length - 1}
                  aria-label="انتقال به پایین"
                >
                  <ChevronDown />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))}
                  aria-label="حذف تصویر"
                  className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
