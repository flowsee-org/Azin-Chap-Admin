'use client';

import { useState, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDialog, FormDialog } from '@/components/admin/AdminKit';
import { resolveAssetUrl } from '@/lib/assets';
import { faNumber } from '@/lib/admin-format';
import { cn } from '@/utils';
import { Link } from '@/i18n/navigation';
import type { ContentFieldDef, ContentFormSectionDef, ContentInfoDef } from '@/lib/content-section-forms';
import {
  FieldGrid,
  SwitchField,
  TextAreaField,
  TextField,
} from '@/components/admin/FormFields';
import { GalleryUploadField, MediaUploadField } from '@/components/admin/MediaUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getPath(source: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!isObject(current)) return undefined;
    return current[key];
  }, source);
}

function setPath<T>(source: T, path: string, value: unknown): T {
  const keys = path.split('.');
  const root: unknown = Array.isArray(source) ? [...source] : { ...(isObject(source) ? source : {}) };
  let cursor = root as JsonObject;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const key = keys[index];
    const child = cursor[key];
    const next = isObject(child) ? { ...child } : {};
    cursor[key] = next;
    cursor = next;
  }
  cursor[keys[keys.length - 1]] = value;
  return root as T;
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function emptyValueFor(field: ContentFieldDef): unknown {
  switch (field.kind) {
    case 'boolean':
      return false;
    case 'number':
      return 0;
    case 'images':
    case 'lines':
    case 'pairs':
    case 'list':
      return [];
    default:
      return '';
  }
}

function emptyItem(fields: ContentFieldDef[]): JsonObject {
  return Object.fromEntries(fields.map((field) => [field.name, emptyValueFor(field)]));
}

function plainText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => plainText(item)).filter(Boolean).join('، ');
  }
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value: string, length = 60): string {
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

function itemPreview(item: JsonObject, fields: ContentFieldDef[]) {
  const imageField = fields.find((field) => field.kind === 'image');
  const image = imageField ? String(item[imageField.name] ?? '') : '';
  const textFields = fields.filter(
    (field) => !field.kind || ['text', 'textarea', 'richtext', 'lines'].includes(field.kind),
  );
  const values = textFields
    .map((field) => ({ name: field.name, value: plainText(item[field.name]) }))
    .filter((entry) => entry.value);
  const primary =
    values.find((entry) => ['title', 'label', 'name', 'value', 'headline'].includes(entry.name)) || values[0];
  const secondary = values
    .filter((entry) => entry !== primary)
    .slice(0, 2)
    .map((entry) => truncate(entry.value, 50))
    .join(' • ');
  return { image, primary: primary?.value || '', secondary };
}

function InfoCard({ info }: { info: ContentInfoDef }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-brand-200/70 bg-brand-50/60 p-3.5 sm:flex-row sm:items-start dark:border-brand-500/20 dark:bg-brand-500/10">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-500 shadow-theme-xs dark:bg-white/5 dark:text-brand-400">
        <Info className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-800 dark:text-white/90">{info.title}</p>
        {info.description ? (
          <p className="mt-0.5 text-xs leading-6 text-gray-500 dark:text-gray-400">{info.description}</p>
        ) : null}
        {info.href && info.linkLabel ? (
          <Link
            href={info.href}
            className={cn(buttonVariants({ variant: 'outline', size: 'xs' }), 'mt-2.5 w-fit bg-white dark:bg-transparent')}
          >
            {info.linkLabel}
            <ArrowLeft className="size-3.5" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function LinesField({
  label,
  hint,
  dir,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  dir?: string;
  value: unknown;
  onChange: (next: string[]) => void;
}) {
  const items = Array.isArray(value) ? value.map((item) => String(item ?? '')) : [];
  const updateItem = (index: number, next: string) =>
    onChange(items.map((item, itemIndex) => (itemIndex === index ? next : item)));

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-gray-600 dark:text-slate-300">{label}</p>
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
          {hint || 'هر پاراگراف را در یک ویرایشگر جدا بنویسید.'}
        </p>
      </div>
      {items.map((item, index) => (
        <div key={index} className="space-y-1.5">
          <RichTextEditor
            label={`پاراگراف ${faNumber(index + 1)}`}
            value={item}
            onChange={(next) => updateItem(index, next)}
            dir={dir === 'ltr' ? 'ltr' : 'rtl'}
            placeholder="متن پاراگراف را اینجا بنویسید…"
          />
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          >
            <Trash2 /> حذف پاراگراف
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, ''])}>
        <Plus /> افزودن پاراگراف
      </Button>
    </div>
  );
}

function PairListField({
  field,
  value,
  onChange,
}: {
  field: ContentFieldDef;
  value: unknown;
  onChange: (next: Array<{ label: string; value: string }>) => void;
}) {
  const rows = Array.isArray(value) ? value.filter(isObject) : [];
  const itemLabel = field.itemLabel || 'مشخصه';
  const update = (index: number, patch: { label?: string; value?: string }) => {
    onChange(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)) as Array<{ label: string; value: string }>);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-gray-600 dark:text-slate-300">{field.label}</p>
        {field.hint ? <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{field.hint}</p> : null}
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {field.emptyText || `هنوز ${itemLabel}‌ای اضافه نشده است.`}
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={index} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {itemLabel} {faNumber(index + 1)}
                </span>
                <div className="flex items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onChange(moveItem(rows, index, -1) as Array<{ label: string; value: string }>)}
                    disabled={index === 0}
                    aria-label="انتقال به بالا"
                  >
                    <ChevronUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onChange(moveItem(rows, index, 1) as Array<{ label: string; value: string }>)}
                    disabled={index === rows.length - 1}
                    aria-label="انتقال به پایین"
                  >
                    <ChevronDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-red-500 hover:text-red-600"
                    onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index) as Array<{ label: string; value: string }>)}
                    aria-label="حذف"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
              <FieldGrid cols={2}>
                <TextField
                  label="عنوان"
                  value={String(row.label ?? '')}
                  onChange={(next) => update(index, { label: next })}
                />
                <TextField
                  label="مقدار"
                  value={String(row.value ?? '')}
                  onChange={(next) => update(index, { value: next })}
                />
              </FieldGrid>
            </div>
          ))}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...rows, { label: '', value: '' }] as Array<{ label: string; value: string }>)}
      >
        <Plus /> افزودن {itemLabel}
      </Button>
    </div>
  );
}

function resolveFieldDefault(field: ContentFieldDef, lang: 'fa' | 'en'): unknown {
  const fallback = field.defaultValue;
  if (fallback === undefined) return undefined;
  if (typeof fallback === 'object' && fallback !== null) return fallback[lang];
  return fallback;
}

function FieldRenderer({
  field,
  value,
  onChange,
  lang,
}: {
  field: ContentFieldDef;
  value: JsonObject;
  onChange: (next: JsonObject) => void;
  lang: 'fa' | 'en';
}) {
  const kind = field.kind || 'text';
  const rawCurrent = getPath(value, field.name);
  const fallback = resolveFieldDefault(field, lang);
  const useFallback =
    fallback !== undefined && (rawCurrent === undefined || rawCurrent === null || rawCurrent === '');
  const current = useFallback ? fallback : rawCurrent;
  const update = (next: unknown) => onChange(setPath(value, field.name, next));
  const full = field.full ?? ['textarea', 'richtext', 'images', 'lines', 'pairs', 'list'].includes(kind);
  const inputDir = field.dir || (lang === 'en' ? 'ltr' : undefined);

  let control: ReactNode;
  switch (kind) {
    case 'textarea':
      control = (
        <TextAreaField
          label={field.label}
          hint={field.hint}
          dir={inputDir}
          rows={field.rows ?? 3}
          placeholder={field.placeholder}
          value={String(current ?? '')}
          onChange={(next) => update(next)}
        />
      );
      break;
    case 'richtext':
      control = (
        <RichTextEditor
          label={field.label}
          value={String(current ?? '')}
          onChange={(next) => update(next)}
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          placeholder={field.placeholder || (lang === 'en' ? 'Write the content here…' : 'متن را اینجا بنویسید…')}
        />
      );
      break;
    case 'image':
      control = (
        <MediaUploadField
          label={field.label}
          previewUrl={String(current ?? '')}
          onChange={({ url }) => update(url)}
          hint={field.hint}
        />
      );
      break;
    case 'images': {
      const urls = Array.isArray(current) ? current.map((item) => String(item ?? '')) : [];
      control = (
        <GalleryUploadField
          label={field.label}
          mediaIds={urls}
          previews={urls}
          onChange={({ previews }) => update(previews)}
          max={24}
        />
      );
      break;
    }
    case 'lines':
      control = (
        <LinesField
          label={field.label}
          hint={field.hint}
          dir={inputDir}
          value={current}
          onChange={(next) => update(next)}
        />
      );
      break;
    case 'boolean':
      control = (
        <SwitchField
          label={field.label}
          description={field.hint}
          checked={Boolean(current)}
          onChange={(next) => update(next)}
        />
      );
      break;
    case 'number':
      control = (
        <TextField
          label={field.label}
          hint={field.hint}
          dir="ltr"
          type="number"
          value={String(current ?? 0)}
          onChange={(next) => update(next === '' ? 0 : Number(next))}
        />
      );
      break;
    case 'pairs':
      control = <PairListField field={field} value={current} onChange={(next) => update(next)} />;
      break;
    case 'list':
      control = <CollectionField field={field} value={current} onChange={(next) => update(next)} lang={lang} />;
      break;
    default:
      control = (
        <TextField
          label={field.label}
          hint={field.hint}
          dir={inputDir}
          placeholder={field.placeholder}
          value={String(current ?? '')}
          onChange={(next) => update(next)}
        />
      );
  }

  return <div className={full ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>{control}</div>;
}

/**
 * Repeated items (timeline steps, stats, gallery, audits…) are shown as a
 * compact table and edited one item at a time inside a dialog. This keeps the
 * content page short and scannable even for sections with many items.
 */
function CollectionField({
  field,
  value,
  onChange,
  lang,
}: {
  field: ContentFieldDef;
  value: unknown;
  onChange: (next: JsonObject[]) => void;
  lang: 'fa' | 'en';
}) {
  const items = Array.isArray(value) ? value.filter(isObject) : [];
  const fields = field.fields || [];
  const itemLabel = field.itemLabel || 'مورد';
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<JsonObject>({});
  const [dialogError, setDialogError] = useState('');
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  const openCreate = () => {
    setEditingIndex(null);
    setDraft(emptyItem(fields));
    setDialogError('');
    setDialogOpen(true);
  };

  const openEdit = (index: number) => {
    setEditingIndex(index);
    setDraft({ ...items[index] });
    setDialogError('');
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingIndex(null);
    setDialogError('');
  };

  const submitItem = () => {
    const hasValue = fields.some((subField) => {
      const nextValue = draft[subField.name];
      if (Array.isArray(nextValue)) return nextValue.length > 0;
      if (subField.kind === 'boolean') return Boolean(nextValue);
      return String(nextValue ?? '').trim().length > 0;
    });
    if (!hasValue) {
      setDialogError('حداقل یکی از موارد این بخش را وارد کنید.');
      return;
    }
    if (editingIndex === null) {
      onChange([...items, draft]);
    } else {
      onChange(items.map((item, index) => (index === editingIndex ? draft : item)));
    }
    closeDialog();
  };

  const confirmDelete = () => {
    if (deleteIndex === null) return;
    onChange(items.filter((_, index) => index !== deleteIndex));
    setDeleteIndex(null);
  };

  const deletePreview =
    deleteIndex !== null
      ? itemPreview(items[deleteIndex], fields).primary || `${itemLabel} ${faNumber(deleteIndex + 1)}`
      : '';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-slate-300">
            {field.label}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-white/5 dark:text-gray-400">
              {faNumber(items.length)} {itemLabel}
            </span>
          </p>
          {field.hint ? (
            <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{field.hint}</p>
          ) : null}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={openCreate}>
          <Plus /> {field.addLabel || `افزودن ${itemLabel}`}
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
            {field.emptyText || `هنوز ${itemLabel}‌ای اضافه نشده است.`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className="w-12 px-4 py-2.5 text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
                    #
                  </TableCell>
                  <TableCell isHeader className="px-4 py-2.5 text-start text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {field.label}
                  </TableCell>
                  <TableCell isHeader className="w-36 px-4 py-2.5 text-end text-xs font-semibold text-gray-500 dark:text-gray-400">
                    عملیات
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => {
                  const preview = itemPreview(item, fields);
                  return (
                    <TableRow key={index} className="border-t border-gray-100 dark:border-gray-800">
                      <TableCell className="px-4 py-2.5 align-middle text-xs text-gray-400">
                        {faNumber(index + 1)}
                      </TableCell>
                      <TableCell className="px-4 py-2.5 align-middle">
                        <div className="flex items-center gap-3">
                          {preview.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveAssetUrl(preview.image)}
                              alt=""
                              className="size-11 shrink-0 rounded-lg border border-gray-200 object-cover dark:border-gray-700"
                            />
                          ) : null}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-800 dark:text-white/90">
                              {preview.primary || `${itemLabel} ${faNumber(index + 1)}`}
                            </p>
                            {preview.secondary ? (
                              <p className="mt-0.5 truncate text-xs leading-5 text-gray-500 dark:text-gray-400">
                                {preview.secondary}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-2.5 align-middle">
                        <div className="flex items-center justify-end gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="انتقال به بالا"
                            aria-label={`انتقال ${itemLabel} به بالا`}
                            disabled={index === 0}
                            onClick={() => onChange(moveItem(items, index, -1))}
                          >
                            <ChevronUp />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="انتقال به پایین"
                            aria-label={`انتقال ${itemLabel} به پایین`}
                            disabled={index === items.length - 1}
                            onClick={() => onChange(moveItem(items, index, 1))}
                          >
                            <ChevronDown />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            title="ویرایش"
                            aria-label={`ویرایش ${itemLabel}`}
                            onClick={() => openEdit(index)}
                          >
                            <Pencil /> ویرایش
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            title="حذف"
                            aria-label={`حذف ${itemLabel}`}
                            className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                            onClick={() => setDeleteIndex(index)}
                          >
                            <Trash2 /> حذف
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          if (!next) closeDialog();
        }}
        title={editingIndex === null ? `افزودن ${itemLabel}` : `ویرایش ${itemLabel} ${faNumber(editingIndex + 1)}`}
        submitLabel={editingIndex === null ? 'افزودن' : 'ذخیره تغییرات'}
        onSubmit={submitItem}
        error={dialogError}
        size={fields.some((subField) => subField.kind === 'richtext') ? 'xl' : 'lg'}
      >
        <FieldGrid cols={2}>
          {fields.map((subField) => (
            <FieldRenderer
              key={subField.name}
              field={subField}
              value={draft}
              onChange={setDraft}
              lang={lang}
            />
          ))}
        </FieldGrid>
      </FormDialog>

      <ConfirmDialog
        open={deleteIndex !== null}
        onOpenChange={(next) => {
          if (!next) setDeleteIndex(null);
        }}
        title={`حذف ${itemLabel}؟`}
        description={`«${deletePreview}» از این فهرست حذف می‌شود. این تغییر پس از ذخیره صفحه اعمال می‌شود.`}
        loading={false}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

const SHARED_EN_MEDIA_KEYS = new Set(['image', 'images', 'heroImage', 'heroImages']);

/**
 * The public website shows Persian media for both locales. Hiding top-level
 * image fields in the English tab prevents edits that would never be visible.
 */
function visibleFieldsForLang(fields: ContentFieldDef[], lang: 'fa' | 'en'): ContentFieldDef[] {
  if (lang !== 'en') return fields;
  return fields.filter((field) => {
    if (field.kind !== 'image' && field.kind !== 'images') return true;
    if (field.name === 'brandLogo') return false;
    const lastKey = field.name.split('.').pop() || '';
    return !SHARED_EN_MEDIA_KEYS.has(lastKey);
  });
}

export function ContentSectionFields({
  sections,
  value,
  onChange,
  lang,
}: {
  sections: ContentFormSectionDef[];
  value: JsonObject;
  onChange: (next: JsonObject) => void;
  lang: 'fa' | 'en';
}) {
  // One group open at a time keeps long sections (e.g. «درباره ما») short and
  // scannable for a non-technical admin. Info-only groups stay fully visible.
  const [openTitles, setOpenTitles] = useState<string[]>(() => {
    const first = sections.find((section) => visibleFieldsForLang(section.fields, lang).length > 0);
    return first ? [first.title] : [];
  });

  const toggleGroup = (title: string) => {
    setOpenTitles((open) => (open.includes(title) ? open.filter((item) => item !== title) : [...open, title]));
  };

  return (
    <>
      {sections.map((section) => {
        const fields = visibleFieldsForLang(section.fields, lang);
        const hasInfo = Boolean(section.info?.length) && lang === 'fa';
        if (fields.length === 0 && !hasInfo) return null;

        const body = (
          <div className="space-y-4">
            {hasInfo ? (section.info || []).map((info) => <InfoCard key={info.title} info={info} />) : null}
            {fields.length > 0 ? (
              <FieldGrid cols={2}>
                {fields.map((field) => (
                  <FieldRenderer
                    key={field.name}
                    field={field}
                    value={value}
                    onChange={onChange}
                    lang={lang}
                  />
                ))}
              </FieldGrid>
            ) : null}
          </div>
        );

        if (fields.length === 0) {
          return (
            <Card key={section.title} className="p-5">
              <div className="mb-4">
                <h2 className="text-base font-bold text-gray-800 dark:text-white/90">{section.title}</h2>
                {section.description ? (
                  <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">{section.description}</p>
                ) : null}
              </div>
              {body}
            </Card>
          );
        }

        const isOpen = openTitles.includes(section.title);
        return (
          <Card key={section.title} className="p-5">
            <button
              type="button"
              onClick={() => toggleGroup(section.title)}
              aria-expanded={isOpen}
              className="flex w-full items-start justify-between gap-3 text-start"
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-gray-800 dark:text-white/90">{section.title}</h2>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-white/5 dark:text-gray-400">
                    {faNumber(fields.length)} مورد
                  </span>
                </span>
                {section.description ? (
                  <span className="mt-1 block text-xs leading-6 text-gray-500 dark:text-gray-400">
                    {section.description}
                  </span>
                ) : null}
              </span>
              <ChevronDown
                className={cn(
                  'mt-1 size-4 shrink-0 text-gray-400 transition-transform',
                  isOpen ? 'rotate-180' : '',
                )}
              />
            </button>
            {isOpen ? <div className="mt-4">{body}</div> : null}
          </Card>
        );
      })}
    </>
  );
}
