'use client';

import { ReactNode, useId } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/utils';

type BaseFieldProps = {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
};

export function TextField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  dir,
  ...props
}: BaseFieldProps & {
  value: string | number;
  onChange: (value: string) => void;
  dir?: string;
  type?: string;
  placeholder?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  minLength?: number;
  maxLength?: number;
  disabled?: boolean;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <Field className={className} data-invalid={Boolean(error)} controlId={id}>
      {label ? (
        <FieldLabel htmlFor={id}>
          {label}
          {required ? <span className="text-red-500">*</span> : null}
        </FieldLabel>
      ) : null}
      <Input
        id={id}
        dir={dir}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {hint && !error ? <FieldDescription>{hint}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  dir,
  rows = 4,
  placeholder,
  disabled,
  onBlur,
}: BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  dir?: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  onBlur?: () => void;
}) {
  const id = useId();
  return (
    <Field className={className} data-invalid={Boolean(error)} controlId={id}>
      {label ? (
        <FieldLabel htmlFor={id}>
          {label}
          {required ? <span className="text-red-500">*</span> : null}
        </FieldLabel>
      ) : null}
      <Textarea
        id={id}
        dir={dir}
        rows={rows}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={Boolean(error)}
      />
      {hint && !error ? <FieldDescription>{hint}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  className,
  value,
  onChange,
  options,
  placeholder = 'انتخاب کنید',
  disabled,
}: BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  placeholder?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <Field className={className} data-invalid={Boolean(error)} controlId={id}>
      {label ? (
        <FieldLabel htmlFor={id}>
          {label}
          {required ? <span className="text-red-500">*</span> : null}
        </FieldLabel>
      ) : null}
      <Select
        items={options}
        value={value || null}
        onValueChange={(next) => onChange(next ? String(next) : '')}
        disabled={disabled}
      >
        <SelectTrigger id={id} aria-invalid={Boolean(error)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && !error ? <FieldDescription>{hint}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

export function SwitchField({
  label,
  description,
  checked,
  onChange,
  disabled,
  className,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <Field orientation="horizontal" className={cn('items-center justify-between rounded-xl border border-gray-200 p-3.5 dark:border-gray-800', className)} controlId={id}>
      <FieldContent>
        <FieldLabel htmlFor={id} className="cursor-pointer">
          {label}
        </FieldLabel>
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </FieldContent>
      <Switch id={id} checked={checked} onCheckedChange={(next) => onChange(Boolean(next))} disabled={disabled} />
    </Field>
  );
}

export function CheckboxField({
  label,
  description,
  checked,
  onChange,
  disabled,
  className,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <Field orientation="horizontal" className={cn('items-start', className)} controlId={id}>
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(Boolean(next))} disabled={disabled} className="mt-0.5" />
      <FieldContent>
        <FieldLabel htmlFor={id} className="cursor-pointer">
          {label}
        </FieldLabel>
        {description ? <FieldDescription>{description}</FieldDescription> : null}
      </FieldContent>
    </Field>
  );
}

export function MultiSelectField({
  label,
  hint,
  options,
  selected,
  onChange,
  emptyText = 'موردی برای انتخاب وجود ندارد.',
  columns = 2,
}: {
  label: string;
  hint?: string;
  options: Array<{ label: string; value: string; description?: string }>;
  selected: string[];
  onChange: (next: string[]) => void;
  emptyText?: string;
  columns?: 1 | 2 | 3;
}) {
  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 px-3 py-4 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {emptyText}
        </p>
      ) : (
        <div
          className={cn(
            'grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-gray-200 p-3 dark:border-gray-800',
            columns === 1 ? 'grid-cols-1' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
          )}
        >
          {options.map((option) => {
            const id = `multi-${option.value}`;
            const isChecked = selected.includes(option.value);
            return (
              <label
                key={option.value}
                htmlFor={id}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors',
                  isChecked
                    ? 'border-brand-300 bg-brand-50/70 dark:border-brand-500/40 dark:bg-brand-500/10'
                    : 'border-transparent hover:bg-gray-50 dark:hover:bg-white/5',
                )}
              >
                <Checkbox
                  id={id}
                  checked={isChecked}
                  onCheckedChange={() => toggle(option.value)}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-gray-700 dark:text-gray-200">{option.label}</span>
                  {option.description ? (
                    <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400" dir="ltr">
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </Field>
  );
}

export type TextPair = { textFa: string; textEn: string };

export function TextPairList({
  label,
  hint,
  rows,
  onChange,
  addLabel = 'افزودن مورد',
  placeholderFa = 'متن فارسی',
  placeholderEn = 'English text',
  emptyText = 'هنوز موردی اضافه نشده است.',
}: {
  label: string;
  hint?: string;
  rows: TextPair[];
  onChange: (next: TextPair[]) => void;
  addLabel?: string;
  placeholderFa?: string;
  placeholderEn?: string;
  emptyText?: string;
}) {
  const update = (index: number, patch: Partial<TextPair>) => {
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
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <div className="space-y-2">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 px-3 py-3 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
            {emptyText}
          </p>
        ) : null}
        {rows.map((row, index) => (
          <div key={index} className="flex items-start gap-2 rounded-xl border border-gray-200 p-2 dark:border-gray-800">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
              <Input value={row.textFa} onChange={(event) => update(index, { textFa: event.target.value })} placeholder={placeholderFa} />
              <Input dir="ltr" value={row.textEn} onChange={(event) => update(index, { textEn: event.target.value })} placeholder={placeholderEn} />
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, -1)} disabled={index === 0} aria-label="انتقال به بالا">
                <ChevronUp />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, 1)} disabled={index === rows.length - 1} aria-label="انتقال به پایین">
                <ChevronDown />
              </Button>
              <Button type="button" variant="ghost" size="icon-xs" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))} aria-label="حذف">
                <Trash2 className="text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => onChange([...rows, { textFa: '', textEn: '' }])}
      >
        <Plus /> {addLabel}
      </Button>
    </Field>
  );
}

export type SpecPair = { labelFa: string; valueFa: string; labelEn: string; valueEn: string };

export function SpecPairList({
  label,
  hint,
  rows,
  onChange,
  addLabel = 'افزودن مشخصه',
  emptyText = 'هنوز مشخصه‌ای اضافه نشده است.',
}: {
  label: string;
  hint?: string;
  rows: SpecPair[];
  onChange: (next: SpecPair[]) => void;
  addLabel?: string;
  emptyText?: string;
}) {
  const update = (index: number, patch: Partial<SpecPair>) => {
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
    <Field>
      <FieldLabel>{label}</FieldLabel>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <div className="space-y-2">
        {rows.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 px-3 py-3 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
            {emptyText}
          </p>
        ) : null}
        {rows.map((row, index) => (
          <div key={index} className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">مشخصه {index + 1}</span>
              <div className="flex items-center gap-0.5">
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, -1)} disabled={index === 0} aria-label="انتقال به بالا">
                  <ChevronUp />
                </Button>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => move(index, 1)} disabled={index === rows.length - 1} aria-label="انتقال به پایین">
                  <ChevronDown />
                </Button>
                <Button type="button" variant="ghost" size="icon-xs" onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))} aria-label="حذف">
                  <Trash2 className="text-red-500" />
                </Button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input value={row.labelFa} onChange={(event) => update(index, { labelFa: event.target.value })} placeholder="عنوان فارسی (مثلاً ضخامت)" />
              <Input value={row.valueFa} onChange={(event) => update(index, { valueFa: event.target.value })} placeholder="مقدار فارسی (مثلاً ۴۰ میکرون)" />
              <Input dir="ltr" value={row.labelEn} onChange={(event) => update(index, { labelEn: event.target.value })} placeholder="Label (EN)" />
              <Input dir="ltr" value={row.valueEn} onChange={(event) => update(index, { valueEn: event.target.value })} placeholder="Value (EN)" />
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() => onChange([...rows, { labelFa: '', valueFa: '', labelEn: '', valueEn: '' }])}
      >
        <Plus /> {addLabel}
      </Button>
    </Field>
  );
}

export function FieldGrid({ children, cols = 2, className }: { children: ReactNode; cols?: 1 | 2 | 3 | 4; className?: string }) {
  return (
    <FieldGroup
      className={cn(
        'grid gap-4',
        cols === 1 ? 'grid-cols-1' : cols === 2 ? 'sm:grid-cols-2' : cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4',
        className,
      )}
    >
      {children}
    </FieldGroup>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">{title}</h3>
      {description ? <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{description}</p> : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}
