'use client';

import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { faNumber } from '@/lib/admin-format';
import type { ContentFieldDef, ContentFormSectionDef } from '@/lib/content-section-forms';
import {
  FieldGrid,
  FormSection,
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
  return (
    <TextAreaField
      label={label}
      hint={hint || 'هر مورد در یک خط'}
      dir={dir}
      rows={Math.min(12, Math.max(3, items.length + 1))}
      value={items.join('\n')}
      onChange={(next) => onChange(next.split('\n'))}
      onBlur={() => {
        const cleaned = items.map((line) => line.trim()).filter(Boolean);
        if (JSON.stringify(cleaned) !== JSON.stringify(items)) onChange(cleaned);
      }}
    />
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
                    size="sm"
                    className="text-red-500 hover:text-red-600"
                    onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index) as Array<{ label: string; value: string }>)}
                  >
                    <Trash2 /> حذف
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
  const current = getPath(value, field.name);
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
      control = <ListField field={field} value={current} onChange={(next) => update(next)} lang={lang} />;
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

function ListField({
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
  const itemLabel = field.itemLabel || field.label;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-slate-300">{field.label}</p>
          {field.hint ? <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{field.hint}</p> : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...items, emptyItem(fields)])}
        >
          <Plus /> {field.addLabel || `افزودن ${itemLabel}`}
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {field.emptyText || `هنوز ${itemLabel}‌ای اضافه نشده است.`}
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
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
                    onClick={() => onChange(moveItem(items, index, -1))}
                    disabled={index === 0}
                    aria-label="انتقال به بالا"
                  >
                    <ChevronUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onChange(moveItem(items, index, 1))}
                    disabled={index === items.length - 1}
                    aria-label="انتقال به پایین"
                  >
                    <ChevronDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-600"
                    onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <Trash2 /> حذف
                  </Button>
                </div>
              </div>
              <FieldGrid cols={2}>
                {fields.map((subField) => (
                  <FieldRenderer
                    key={subField.name}
                    field={subField}
                    value={item}
                    onChange={(next) => onChange(items.map((row, rowIndex) => (rowIndex === index ? next : row)))}
                    lang={lang}
                  />
                ))}
              </FieldGrid>
            </div>
          ))}
        </div>
      )}
    </div>
  );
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
  return (
    <>
      {sections.map((section) => (
        <Card key={section.title} className="p-5">
          <FormSection title={section.title} description={section.description}>
            <FieldGrid cols={2}>
              {section.fields.map((field) => (
                <FieldRenderer
                  key={field.name}
                  field={field}
                  value={value}
                  onChange={onChange}
                  lang={lang}
                />
              ))}
            </FieldGrid>
          </FormSection>
        </Card>
      ))}
    </>
  );
}
