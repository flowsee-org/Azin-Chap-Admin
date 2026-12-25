'use client';

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';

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
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    setError('');
    const next = [...rows];
    try {
      for (const file of files) {
        if (next.length >= max) {
          setError(`حداکثر ${max} تصویر قابل افزودن است.`);
          break;
        }
        const body = new FormData();
        body.append('file', file);
        const response = await fetch(`${BASE_PATH}/api/admin/upload`, { method: 'POST', body });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data?.media) throw new Error(data?.error || 'بارگذاری تصویر انجام نشد.');
        next.push({
          mediaId: data.media.id,
          publicUrl: data.media.publicUrl,
          altFa: data.media.originalName ? String(data.media.originalName).replace(/\.[^.]+$/, '') : '',
          altEn: '',
        });
      }
      onChange(next);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'بارگذاری تصویر انجام نشد.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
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

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
          {hint ? <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p> : null}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple
          className="hidden"
          onChange={(event) => void upload(Array.from(event.target.files || []))}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={uploading || rows.length >= max}
        >
          {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
          {uploading ? 'در حال بارگذاری…' : `افزودن تصویر (${rows.length}/${max})`}
        </Button>
      </div>

      {error ? <p className="text-xs text-red-500">{error}</p> : null}

      {rows.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-6 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          <ImageIcon className="size-4" /> هنوز تصویری به گالری اضافه نشده است.
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div key={`${row.mediaId}-${index}`} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3 sm:flex-row sm:items-center dark:border-gray-800">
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
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, -1)} disabled={index === 0} aria-label="انتقال به بالا">
                  <ChevronUp />
                </Button>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, 1)} disabled={index === rows.length - 1} aria-label="انتقال به پایین">
                  <ChevronDown />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))}
                  aria-label="حذف تصویر"
                >
                  <Trash2 className="text-red-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
