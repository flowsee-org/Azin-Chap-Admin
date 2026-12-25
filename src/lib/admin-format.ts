export function faNumber(value: number | string | null | undefined, fallback = '—') {
  if (value === null || value === undefined || value === '') return fallback;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value);
  return numeric.toLocaleString('fa-IR');
}

export function formatDateFa(value?: string | Date | null, fallback = '—') {
  if (!value) return fallback;
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value));
  } catch {
    return fallback;
  }
}

export function formatDateTimeFa(value?: string | Date | null, fallback = '—') {
  if (!value) return fallback;
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return fallback;
  }
}

export function formatBytes(value?: string | number | null) {
  if (value === null || value === undefined || value === '') return '—';
  const bytes = Number(value);
  if (!Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${faNumber(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} کیلوبایت`;
  return `${(bytes / (1024 * 1024)).toLocaleString('fa-IR', { maximumFractionDigits: 2 })} مگابایت`;
}

export function getLocalized<T extends Record<string, any>>(
  items: T[] | undefined | null,
  locale: 'fa' | 'en',
  fallbackLocale: 'fa' | 'en' = 'fa',
) {
  if (!Array.isArray(items)) return undefined;
  return items.find((item) => item.locale === locale) || items.find((item) => item.locale === fallbackLocale) || items[0];
}

export function getText(items: Array<Record<string, any>> | undefined | null, field: string, locale: 'fa' | 'en' = 'fa') {
  const item = getLocalized(items, locale);
  return String(item?.[field] ?? '');
}

export function dateInputValue(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export const PUBLISH_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'پیش‌نویس' },
  { value: 'PUBLISHED', label: 'منتشر شده' },
];

export const PUBLISH_STATUS_LABEL: Record<string, string> = {
  DRAFT: 'پیش‌نویس',
  PUBLISHED: 'منتشر شده',
  ARCHIVED: 'بایگانی‌شده',
};

export const INQUIRY_STATUS_LABEL: Record<string, string> = {
  NEW: 'جدید',
  REVIEWED: 'بررسی‌شده',
  CONTACTED: 'تماس گرفته شد',
  CLOSED: 'بسته‌شده',
  SPAM: 'هرزنامه',
};

export const MACHINE_TYPE_OPTIONS = [
  { value: 'OFFSET', label: 'افست' },
  { value: 'DIE_CUT', label: 'داي‌کات' },
  { value: 'RIGID_BOX', label: 'جعبه سخت' },
  { value: 'FINISHING', label: 'پس‌ازچاپ' },
  { value: 'OTHER', label: 'سایر' },
];

export const MACHINE_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  MACHINE_TYPE_OPTIONS.map((item) => [item.value, item.label]),
);

export const ROLE_OPTIONS = [
  { value: 'SUPER_ADMIN', label: 'سوپر ادمین' },
  { value: 'ADMIN', label: 'ادمین' },
  { value: 'EDITOR', label: 'ویرایشگر' },
];

export const ROLE_LABEL: Record<string, string> = Object.fromEntries(
  ROLE_OPTIONS.map((item) => [item.value, item.label]),
);

export const DAY_NAMES = ['دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه', 'یک‌شنبه'];

export function specsJsonToText(value: unknown) {
  if (!Array.isArray(value)) return '';
  return value
    .map((item: any) => `${item?.label || ''} | ${item?.value || ''}`.trim())
    .join('\n');
}

export function textPairsToLines(value: unknown) {
  if (!Array.isArray(value)) return '';
  return value.map((item: any) => String(item?.text ?? item ?? '')).filter(Boolean).join('\n');
}

export function parseLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}
