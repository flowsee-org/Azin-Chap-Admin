'use client';

import { useRef, useState } from 'react';
import { Image as ImageIcon, LoaderCircle, Paperclip, Trash2, Upload } from 'lucide-react';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';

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

/** Single media picker backed by /api/admin/upload. */
export function MediaUploadField({
  label,
  mediaId,
  previewUrl,
  onChange,
  accept = 'image/jpeg,image/png,image/webp,image/avif,image/gif',
  hint = 'JPG، PNG، WebP یا AVIF',
  variant = 'image',
}: SingleProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch(`${BASE_PATH}/api/admin/upload`, { method: 'POST', body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.media) throw new Error(data?.error || 'بارگذاری فایل انجام نشد.');
      onChange({ id: data.media.id, url: data.media.publicUrl });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'بارگذاری فایل انجام نشد.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-slate-300">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm text-gray-600 dark:text-slate-300 transition-colors hover:border-brand-500 hover:text-gray-900 dark:hover:text-white/90 disabled:opacity-50"
        >
          {uploading ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}
          {uploading ? 'در حال بارگذاری...' : mediaId ? 'تغییر فایل' : 'بارگذاری فایل'}
        </button>
        <span className="text-xs text-gray-400 dark:text-slate-500">{hint}</span>
      </div>
      {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
      {previewUrl ? (
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3 p-2">
          {variant === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveAssetUrl(previewUrl)}
              alt="پیش‌نمایش"
              className="h-16 w-24 rounded-md border border-gray-200 dark:border-gray-800 object-cover"
            />
          ) : (
            <a
              href={resolveAssetUrl(previewUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-brand-600 dark:text-brand-400 hover:underline"
            >
              <Paperclip size={16} /> مشاهده فایل فعلی
            </a>
          )}
          <button
            type="button"
            onClick={() => onChange({ id: '', url: '' })}
            className="inline-flex items-center gap-1 rounded-md border border-gray-300 dark:border-gray-700 px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:border-red-400/40 hover:text-red-600 dark:text-red-300"
            title="حذف فایل"
          >
            <Trash2 size={13} /> حذف
          </button>
        </div>
      ) : mediaId ? (
        <p className="mt-2 text-xs text-gray-400 dark:text-slate-500">فایل انتخاب شده است.</p>
      ) : null}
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

/** Multiple image picker for entity galleries. */
export function GalleryUploadField({ label, mediaIds, previews, onChange, max = 12 }: GalleryProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    const nextIds = [...mediaIds];
    const nextPreviews = [...previews];
    try {
      for (const file of files) {
        if (nextIds.length >= max) {
          setError(`حداکثر ${max} تصویر قابل انتخاب است.`);
          break;
        }
        const body = new FormData();
        body.append('file', file);
        const response = await fetch(`${BASE_PATH}/api/admin/upload`, { method: 'POST', body });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data?.media) throw new Error(data?.error || 'بارگذاری تصویر انجام نشد.');
        nextIds.push(data.media.id);
        nextPreviews.push(data.media.publicUrl);
      }
      onChange({ ids: nextIds, previews: nextPreviews });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'بارگذاری تصویر انجام نشد.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-slate-300">{label}</label>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple
        className="hidden"
        onChange={(event) => void upload(Array.from(event.target.files || []))}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading || mediaIds.length >= max}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm text-gray-600 dark:text-slate-300 transition-colors hover:border-brand-500 hover:text-gray-900 dark:hover:text-white/90 disabled:opacity-50"
      >
        {uploading ? <LoaderCircle size={16} className="animate-spin" /> : <ImageIcon size={16} />}
        {uploading ? 'در حال بارگذاری...' : `افزودن تصویر (${mediaIds.length}/${max})`}
      </button>
      {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
      {mediaIds.length > 0 ? (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {mediaIds.map((id, index) => (
            <div key={`${id}-${index}`} className="group relative overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveAssetUrl(previews[index])} alt={`تصویر گالری ${index + 1}`} className="h-20 w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({
                  ids: mediaIds.filter((_, itemIndex) => itemIndex !== index),
                  previews: previews.filter((_, itemIndex) => itemIndex !== index),
                })}
                className="absolute left-1 top-1 grid h-6 w-6 place-items-center rounded-md bg-black/70 text-red-600 dark:text-red-300 hover:bg-red-500 hover:text-gray-900 dark:hover:text-white/90"
                title="حذف تصویر"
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
