'use client';

import React, { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, Plus, Trash2, Upload, LoaderCircle } from 'lucide-react';
import { IMAGE_ACCEPT, IMAGE_HINT } from '@/lib/media-client';
import { useMediaUpload } from '@/components/admin/useMediaUpload';
import { UploadProgress } from '@/components/admin/UploadProgress';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type Json = unknown;
type JsonObject = Record<string, Json>;

const LABELS: Record<string, string> = {
  title: 'عنوان',
  subtitle: 'زیرعنوان',
  description: 'توضیح',
  summary: 'خلاصه',
  content: 'متن',
  eyebrow: 'پیش‌عنوان',
  code: 'کد',
  id: 'شناسه',
  slug: 'نامک (Slug)',
  href: 'لینک',
  label: 'برچسب',
  labelFa: 'برچسب فارسی',
  labelEn: 'برچسب انگلیسی',
  fullLabelFa: 'برچسب کامل فارسی',
  fullLabelEn: 'برچسب کامل انگلیسی',
  value: 'مقدار',
  name: 'نام',
  role: 'سمت',
  company: 'شرکت',
  quote: 'متن نظر',
  image: 'تصویر',
  images: 'تصاویر',
  gallery: 'گالری',
  heroImage: 'تصویر هدر',
  heroImages: 'تصاویر هدر',
  facilityImage: 'تصویر مجموعه',
  brandLogo: 'لوگوی برند',
  icon: 'آیکون',
  iconName: 'نام آیکون',
  primaryCta: 'دکمه اصلی',
  secondaryCta: 'دکمه دوم',
  metrics: 'شاخص‌ها',
  items: 'موارد',
  steps: 'مراحل',
  specs: 'مشخصات',
  filters: 'فیلترها',
  applications: 'کاربردها',
  features: 'ویژگی‌ها',
  films: 'فیلم‌ها',
  list: 'فهرست',
  stats: 'آمار',
  values: 'ارزش‌ها',
  status: 'وضعیت',
  scope: 'دامنه',
  issuer: 'صادرکننده',
  year: 'سال',
  duration: 'مدت زمان',
  step: 'مرحله',
  num: 'شماره',
  specCode: 'کد فنی',
  layerStructure: 'ساختار لایه',
  thickness: 'ضخامت',
  barrierSpec: 'مشخصات سد',
  minOrder: 'حداقل سفارش',
  shortLabel: 'برچسب کوتاه',
  category: 'دسته‌بندی',
  categoryLabel: 'نام دسته',
  client: 'کارفرما',
  material: 'ساختار فیلم',
  addressLabel: 'برچسب آدرس',
  addressValue: 'آدرس',
  phoneLabel: 'برچسب تلفن',
  phoneValue: 'تلفن',
  emailLabel: 'برچسب ایمیل',
  emailValue: 'ایمیل',
  hoursLabel: 'برچسب ساعت کاری',
  hoursValue: 'ساعت کاری',
  submitButton: 'دکمه ارسال',
  successMessage: 'پیام موفقیت',
  searchPlaceholder: 'متن جست‌وجو',
  emptySearch: 'پیام نتیجه خالی',
  readMore: 'متن ادامه مطلب',
  allLabel: 'برچسب همه',
  allCategoriesLabel: 'همه دسته‌ها',
  viewDetailLabel: 'مشاهده جزئیات',
  requestQuoteLabel: 'درخواست استعلام',
  backToCatalogLabel: 'بازگشت به کاتالوگ',
  structureLabel: 'برچسب ساختار',
  thicknessLabel: 'برچسب ضخامت',
  barrierLabel: 'برچسب سد',
  minOrderLabel: 'برچسب حداقل سفارش',
  applicationsLabel: 'برچسب کاربردها',
  watermark: 'واترمارک',
  copyright: 'کپی‌رایت',
  langButton: 'دکمه زبان',
  quickLinksTitle: 'عنوان دسترسی سریع',
  productsTitle: 'عنوان ستون خدمات',
  contactTitle: 'عنوان ستون تماس',
  visible: 'نمایش',
  sortOrder: 'ترتیب نمایش',
};

function humanize(key: string) {
  return LABELS[key] || key;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPrimitiveList(value: unknown[]): boolean {
  return value.every((item) => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean');
}

function emptyLike(value: Json): Json {
  if (typeof value === 'string') return '';
  if (typeof value === 'number') return 0;
  if (typeof value === 'boolean') return false;
  if (Array.isArray(value)) return [];
  if (isObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, emptyLike(child)]));
  }
  return '';
}

function resolvePreviewSrc(value: string, siteUrl: string) {
  if (!value) return '';
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (value.startsWith('/api/media/')) return value;
  return `${siteUrl.replace(/\/$/, '')}${value.startsWith('/') ? value : `/${value}`}`;
}

function ImageField({
  value,
  onChange,
  siteUrl,
}: {
  value: string;
  onChange: (next: string) => void;
  siteUrl: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { upload, stage, percent, busy, error } = useMediaUpload();
  const [dragging, setDragging] = useState(false);

  const uploadFile = async (file: File) => {
    const media = await upload(file);
    if (media) onChange(media.publicUrl);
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
    <div
      className={
        dragging
          ? 'space-y-2 rounded-xl bg-brand-50/70 p-2 ring-1 ring-brand-400 dark:bg-brand-500/10'
          : 'space-y-2'
      }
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
    >
      <div className="flex items-center gap-2">
        <input
          dir="ltr"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="/images/... یا آدرس کامل تصویر"
          className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:bg-white/3 dark:text-slate-200 dark:focus:border-brand-500/40"
        />
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-2 text-xs font-medium text-gray-600 transition-colors hover:border-brand-500 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:text-slate-300 dark:hover:text-white/90"
          title="بارگذاری تصویر از سیستم"
        >
          {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Upload size={14} />}
          {busy ? 'در حال بارگذاری…' : 'بارگذاری تصویر'}
        </button>
      </div>

      <UploadProgress stage={stage} percent={percent} />

      {error ? (
        <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">{error}</p>
      ) : (
        <p className="text-[11px] leading-5 text-gray-400 dark:text-slate-500">
          تصویر را بکشید و اینجا رها کنید یا از سیستم انتخاب کنید. {IMAGE_HINT} (حداکثر ۴ مگابایت)
        </p>
      )}

      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-2 dark:border-gray-800 dark:bg-white/3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvePreviewSrc(value, siteUrl)}
            alt="پیش‌نمایش تصویر"
            className="h-16 w-24 rounded-lg border border-gray-200 object-cover dark:border-gray-800"
          />
          <div className="min-w-0 flex-1 text-[11px] text-gray-400 dark:text-slate-500">
            <p className="truncate" dir="ltr" title={value}>{value}</p>
            <button
              type="button"
              onClick={() => onChange('')}
              className="mt-1 inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-[11px] text-red-600 transition-colors hover:border-red-400 hover:bg-red-50 dark:border-gray-700 dark:text-red-400 dark:hover:bg-red-500/10"
            >
              <Trash2 size={12} /> حذف تصویر
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PrimitiveListEditor({
  items,
  onChange,
  fieldKey,
}: {
  items: Array<string | number | boolean>;
  onChange: (next: string[]) => void;
  fieldKey: string;
}) {
  const [text, setText] = useState(items.map((item) => String(item)).join('\n'));

  useEffect(() => {
    const parsed = text.split('\n');
    if (JSON.stringify(parsed) !== JSON.stringify(items.map((item) => String(item)))) {
      setText(items.map((item) => String(item)).join('\n'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  return (
    <textarea
      dir={/link|href|url/i.test(fieldKey) ? 'ltr' : undefined}
      rows={Math.min(8, Math.max(2, items.length + 1))}
      value={text}
      onChange={(event) => {
        const raw = event.target.value;
        setText(raw);
        onChange(raw.split('\n'));
      }}
      onBlur={() => {
        const cleaned = text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
        setText(cleaned.join('\n'));
        onChange(cleaned);
      }}
      placeholder="هر مورد در یک خط"
      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
    />
  );
}

function ArrayEditor({
  value,
  onChange,
  fieldKey,
  depth,
  siteUrl,
  richTextDir,
  stepRichTextDir,
}: {
  value: Json[];
  onChange: (next: Json[]) => void;
  fieldKey: string;
  depth: number;
  siteUrl: string;
  richTextDir?: 'rtl' | 'ltr';
  stepRichTextDir?: 'rtl' | 'ltr';
}) {
  const [pendingDelete, setPendingDelete] = useState<number | null>(null);
  const primitive = isPrimitiveList(value);
  if (primitive) {
    return (
      <PrimitiveListEditor
        items={value as Array<string | number | boolean>}
        onChange={(next) => onChange(next)}
        fieldKey={fieldKey}
      />
    );
  }

  const template = (value[0] !== undefined ? emptyLike(value[0]) : {}) as Json;

  return (
    <div className="space-y-3">
      {value.map((item, index) => (
        <div key={index} className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 dark:bg-gray-100 dark:bg-slate-800/70 px-2 py-1 text-[11px] font-semibold text-gray-600 dark:text-slate-300">
              {humanize(fieldKey)} — مورد {index + 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="انتقال به بالا"
                disabled={index === 0}
                onClick={() => {
                  const next = [...value];
                  [next[index - 1], next[index]] = [next[index], next[index - 1]];
                  onChange(next);
                }}
                className="rounded-md p-1.5 text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800 hover:text-gray-900 dark:hover:text-white/90 disabled:opacity-30"
              >
                <ChevronUp size={14} />
              </button>
              <button
                type="button"
                title="انتقال به پایین"
                disabled={index === value.length - 1}
                onClick={() => {
                  const next = [...value];
                  [next[index + 1], next[index]] = [next[index], next[index + 1]];
                  onChange(next);
                }}
                className="rounded-md p-1.5 text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800 hover:text-gray-900 dark:hover:text-white/90 disabled:opacity-30"
              >
                <ChevronDown size={14} />
              </button>
              {pendingDelete === index ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                  حذف شود؟
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDelete(null);
                      onChange(value.filter((_, itemIndex) => itemIndex !== index));
                    }}
                    className="rounded-md bg-red-600 px-1.5 py-1 font-medium text-white hover:bg-red-500"
                  >
                    بله
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(null)}
                    className="rounded-md px-1.5 py-1 hover:bg-gray-100 dark:hover:bg-white/5"
                  >
                    نه
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  title="حذف مورد"
                  onClick={() => setPendingDelete(index)}
                  className="rounded-md p-1.5 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          <ValueEditor
            value={item}
            onChange={(nextValue) => {
              const next = [...value];
              next[index] = nextValue;
              onChange(next);
            }}
            fieldKey={fieldKey}
            depth={depth + 1}
            siteUrl={siteUrl}
            richTextDir={fieldKey === 'steps' ? stepRichTextDir : richTextDir}
            stepRichTextDir={stepRichTextDir}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, isObject(template) ? emptyLike(template) : ''])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 px-3 py-2 text-xs text-gray-600 dark:text-slate-300 hover:border-brand-500 hover:text-gray-900 dark:hover:text-white/90"
      >
        <Plus size={14} /> افزودن {humanize(fieldKey)}
      </button>
    </div>
  );
}

function ValueEditor({
  value,
  onChange,
  fieldKey,
  depth,
  siteUrl,
  richTextDir,
  stepRichTextDir,
}: {
  value: Json;
  onChange: (next: Json) => void;
  fieldKey: string;
  depth: number;
  siteUrl: string;
  richTextDir?: 'rtl' | 'ltr';
  stepRichTextDir?: 'rtl' | 'ltr';
}) {
  if (Array.isArray(value)) {
    return (
      <ArrayEditor
        value={value}
        onChange={(next) => onChange(next)}
        fieldKey={fieldKey}
        depth={depth}
        siteUrl={siteUrl}
        richTextDir={richTextDir}
        stepRichTextDir={stepRichTextDir}
      />
    );
  }

  if (isObject(value)) {
    const keys = Object.keys(value);
    return (
      <div className={depth > 0 ? 'grid gap-3 sm:grid-cols-2' : 'space-y-4'}>
        {keys.map((key) => (
          <div
            key={key}
            className={
              isObject(value[key]) || Array.isArray(value[key])
                ? `${depth > 0 ? 'sm:col-span-2' : ''} rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/3 p-3`
                : ''
            }
          >
            <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-gray-500 dark:text-slate-400">
              <span>{humanize(key)}</span>
              <span className="text-[10px] font-normal text-gray-500 dark:text-slate-600" dir="ltr">{key}</span>
            </label>
            <ValueEditor
              value={value[key]}
              onChange={(next) => onChange({ ...value, [key]: next })}
              fieldKey={key}
              depth={depth + 1}
              siteUrl={siteUrl}
              richTextDir={richTextDir}
              stepRichTextDir={stepRichTextDir}
            />
          </div>
        ))}
        {keys.length === 0 ? <p className="text-xs text-gray-400 dark:text-slate-500">این بخش خالی است.</p> : null}
      </div>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(event.target.checked)}
          className="h-4 w-4 accent-brand-500"
        />
        <span>{value ? 'فعال' : 'غیرفعال'}</span>
      </label>
    );
  }

  if (typeof value === 'number') {
    return (
      <input
        type="number"
        dir="ltr"
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
      />
    );
  }

  const stringValue = String(value ?? '');
  const isImageField = /image|logo|photo|cover|avatar|ogImage/i.test(fieldKey) || /^\/images\//.test(stringValue);
  if (isImageField) {
    return <ImageField value={stringValue} onChange={(next) => onChange(next)} siteUrl={siteUrl} />;
  }

  if (richTextDir && /^(description|content)$/i.test(fieldKey)) {
    return (
      <RichTextEditor
        label={humanize(fieldKey)}
        value={stringValue}
        onChange={(html) => onChange(html)}
        dir={richTextDir}
        placeholder="متن را اینجا بنویسید…"
      />
    );
  }

  const longText = stringValue.length > 90 || /description|content|summary|text|quote|subtitle|story|paragraph|message|answer|scope/i.test(fieldKey);
  if (longText) {
    return (
      <textarea
        rows={Math.min(8, Math.max(3, Math.ceil(stringValue.length / 70)))}
        value={stringValue}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm leading-6 text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
      />
    );
  }

  return (
    <div className="relative">
      {isImageField ? <ImageIcon size={14} className="absolute right-3 top-2.5 text-gray-400 dark:text-slate-500" /> : null}
      <input
        dir={/href|link|url|slug|id|email|image|logo|code/i.test(fieldKey) ? 'ltr' : undefined}
        value={stringValue}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-700 dark:text-slate-200 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none"
      />
    </div>
  );
}

export function SectionFieldEditor({
  value,
  onChange,
  siteUrl,
  richTextDir,
}: {
  value: JsonObject;
  onChange: (next: JsonObject) => void;
  siteUrl: string;
  richTextDir?: 'rtl' | 'ltr';
}) {
  return (
    <ValueEditor
      value={value}
      onChange={(next) => onChange((next || {}) as JsonObject)}
      fieldKey="section"
      depth={0}
      siteUrl={siteUrl}
      stepRichTextDir={richTextDir}
    />
  );
}
