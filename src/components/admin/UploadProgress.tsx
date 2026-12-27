'use client';

import type { UploadStage } from '@/lib/media-client';

export function UploadProgress({
  stage,
  percent,
  label,
}: {
  stage: UploadStage | null;
  percent: number;
  label?: string;
}) {
  if (!stage) return null;
  const defaultLabel =
    stage === 'preparing'
      ? 'در حال آماده‌سازی و فشرده‌سازی…'
      : percent >= 100
        ? 'در حال ثبت فایل…'
        : percent > 0
          ? `در حال بارگذاری… ${percent.toLocaleString('fa-IR')}٪`
          : 'در حال بارگذاری…';
  const width = stage === 'preparing' ? 15 : Math.max(8, percent);

  return (
    <div className="mt-2 w-full">
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-gray-500 dark:text-gray-400">
        <span>{label || defaultLabel}</span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={stage === 'uploading' ? percent : undefined}
      >
        <div
          className="h-full rounded-full bg-brand-500 transition-all duration-200"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
