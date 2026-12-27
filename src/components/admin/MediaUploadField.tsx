'use client';

import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { FileText, Image as ImageIcon, LoaderCircle, Paperclip, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resolveAssetUrl } from '@/lib/assets';
import { IMAGE_ACCEPT, IMAGE_HINT, MEDIA_ACCEPT } from '@/lib/media-client';
import { useMediaUpload } from '@/components/admin/useMediaUpload';
import { UploadProgress } from '@/components/admin/UploadProgress';
import { cn } from '@/utils';

export type UploadedMedia = { id: string; publicUrl: string; originalName?: string; mimeType?: string };

type SingleProps = {
  label: string;
  mediaId?: string;
  previewUrl?: string;
  onChange: (next: { id: string; url: string }) => void;
  accept?: string;
  hint?: string;
  variant?: 'image' | 'document';
};

/** Single media picker backed by /api/admin/upload (drag/drop, click, paste). */
export function MediaUploadField({
  label,
  mediaId,
  previewUrl,
  onChange,
  accept,
  hint,
  variant = 'image',
}: SingleProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, stage, percent, busy, error, setError } = useMediaUpload();
  const [dragging, setDragging] = useState(false);

  const acceptedTypes = accept || (variant === 'document' ? MEDIA_ACCEPT : IMAGE_ACCEPT);
  const helperText = hint || (variant === 'document' ? 'PDF، JPG، PNG یا WebP — حداکثر ۴ مگابایت' : IMAGE_HINT);

  const uploadFile = async (file: File) => {
    const media = await upload(file);
    if (media) onChange({ id: media.id, url: media.publicUrl });
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (busy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (busy) return;
    const file = Array.from(event.clipboardData.files || [])[0];
    if (!file) return;
    event.preventDefault();
    void uploadFile(file);
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-slate-300">{label}</label>
      <div
        tabIndex={0}
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={handleDrop}
        onPaste={handlePaste}
        className={cn(
          'rounded-xl border border-dashed p-3 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-brand-500/20',
          dragging
            ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-500/10'
            : 'border-gray-300 bg-gray-50/60 dark:border-gray-700 dark:bg-white/2',
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept={acceptedTypes}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
          }}
        />

        {previewUrl ? (
          <div className="flex flex-wrap items-center gap-3">
            {variant === 'image' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveAssetUrl(previewUrl)}
                alt="پیش‌نمایش"
                className="h-20 w-28 rounded-lg border border-gray-200 object-cover dark:border-gray-800"
              />
            ) : (
              <a
                href={resolveAssetUrl(previewUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-brand-600 hover:underline dark:text-brand-400"
              >
                <Paperclip size={16} /> مشاهده فایل فعلی
              </a>
            )}
            <div className="min-w-0 flex-1">
              {mediaId ? <p className="text-xs font-medium text-gray-600 dark:text-gray-300">فایل انتخاب شده است.</p> : null}
              <p className="mt-0.5 text-[11px] leading-5 text-gray-400 dark:text-gray-500">
                برای تغییر، فایل جدید را بکشید و اینجا رها کنید یا دکمه را بزنید.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="xs" onClick={() => fileRef.current?.click()} disabled={busy}>
                {busy ? <LoaderCircle className="animate-spin" /> : <Upload />}
                تغییر
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => {
                  setError('');
                  onChange({ id: '', url: '' });
                }}
                disabled={busy}
                className="text-red-600 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                <Trash2 /> حذف
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg px-3 py-4 text-center transition-colors hover:bg-white/60 disabled:cursor-wait dark:hover:bg-white/3"
          >
            {busy ? (
              <LoaderCircle className="size-6 animate-spin text-brand-500" />
            ) : variant === 'image' ? (
              <ImageIcon className="size-6 text-gray-400" />
            ) : (
              <FileText className="size-6 text-gray-400" />
            )}
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {busy
                ? stage === 'preparing'
                  ? 'در حال آماده‌سازی…'
                  : 'در حال بارگذاری…'
                : variant === 'image'
                  ? 'تصویر را اینجا رها کنید یا کلیک کنید'
                  : 'فایل را اینجا رها کنید یا کلیک کنید'}
            </span>
            <span className="text-[11px] leading-5 text-gray-400 dark:text-gray-500">{helperText}</span>
          </button>
        )}

        <UploadProgress stage={stage} percent={percent} />
      </div>
      {error ? <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

type GalleryProps = {
  label: string;
  mediaIds: string[];
  previews: string[];
  onChange: (next: { ids: string[]; previews: string[] }) => void;
  max?: number;
};

/** Multiple image picker for entity galleries (drag/drop + click, progress per file). */
export function GalleryUploadField({ label, mediaIds, previews, onChange, max = 12 }: GalleryProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, stage, percent, busy, error, setError } = useMediaUpload();
  const [progressInfo, setProgressInfo] = useState<{ index: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const uploadFiles = async (incoming: File[]) => {
    if (incoming.length === 0) return;
    const remaining = max - mediaIds.length;
    if (remaining <= 0) {
      setError(`حداکثر ${max.toLocaleString('fa-IR')} تصویر قابل انتخاب است.`);
      return;
    }
    const files = incoming.slice(0, remaining);
    const ignoredCount = incoming.length - files.length;

    const nextIds = [...mediaIds];
    const nextPreviews = [...previews];
    let failed = false;

    for (let index = 0; index < files.length; index += 1) {
      setProgressInfo({ index: index + 1, total: files.length });
      const media = await upload(files[index]);
      if (!media) {
        failed = true;
        break;
      }
      nextIds.push(media.id);
      nextPreviews.push(media.publicUrl);
      onChange({ ids: [...nextIds], previews: [...nextPreviews] });
    }

    setProgressInfo(null);
    if (fileRef.current) fileRef.current.value = '';
    if (!failed && ignoredCount > 0) {
      setError(`فقط ${files.length.toLocaleString('fa-IR')} تصویر اول اضافه شد؛ حداکثر ${max.toLocaleString('fa-IR')} تصویر مجاز است.`);
    }
  };

  const progressLabel =
    progressInfo && stage
      ? `در حال بارگذاری ${progressInfo.index.toLocaleString('fa-IR')} از ${progressInfo.total.toLocaleString('fa-IR')}${
          stage === 'uploading' && percent > 0 ? ` — ${percent.toLocaleString('fa-IR')}٪` : ''
        }`
      : undefined;

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-slate-300">{label}</label>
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
            size="xs"
            onClick={() => fileRef.current?.click()}
            disabled={busy || mediaIds.length >= max}
          >
            {busy ? <LoaderCircle className="animate-spin" /> : <ImageIcon />}
            {busy ? 'در حال بارگذاری…' : `افزودن تصویر (${mediaIds.length.toLocaleString('fa-IR')}/${max.toLocaleString('fa-IR')})`}
          </Button>
        </div>
        <UploadProgress stage={stage} percent={percent} label={progressLabel} />
      </div>
      {error ? <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
      {mediaIds.length > 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {mediaIds.map((id, index) => (
            <div
              key={`${id}-${index}`}
              className="group relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveAssetUrl(previews[index])}
                alt={`تصویر گالری ${index + 1}`}
                className="h-20 w-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ids: mediaIds.filter((_, itemIndex) => itemIndex !== index),
                    previews: previews.filter((_, itemIndex) => itemIndex !== index),
                  })
                }
                className="absolute left-1 top-1 grid h-6 w-6 place-items-center rounded-md bg-black/70 text-white transition-colors hover:bg-red-500"
                title="حذف تصویر"
                aria-label={`حذف تصویر ${index + 1}`}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
