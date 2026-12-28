'use client';

import { ReactNode, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, LoaderCircle, MoreHorizontal, Pencil, Plus, Search, Trash2, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils';

export function PageHeader({
  title,
  description,
  icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white/90">
          {icon ? <span className="text-brand-500 dark:text-brand-400">{icon}</span> : null}
          <span>{title}</span>
        </h1>
        {description ? (
          <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-500 dark:text-gray-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const NOTICE_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
} as const;

const NOTICE_VARIANT = {
  success: 'success',
  error: 'destructive',
  warning: 'warning',
  info: 'info',
} as const;

export function Notice({
  type = 'info',
  title,
  children,
  onClose,
}: {
  type?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  children?: ReactNode;
  onClose?: () => void;
}) {
  const Icon = NOTICE_ICON[type];
  const content = children ?? title;
  if (!content) return null;
  return (
    <Alert variant={NOTICE_VARIANT[type]}>
      <Icon />
      {title && children ? <AlertTitle>{title}</AlertTitle> : title ? <AlertTitle>{title}</AlertTitle> : null}
      {children ? <AlertDescription>{children}</AlertDescription> : null}
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          className="absolute inset-e-2 top-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-500 transition hover:bg-black/5 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          بستن
        </button>
      ) : null}
    </Alert>
  );
}

export function LoadingBlock({ label = 'در حال بارگذاری…' }: { label?: string }) {
  return (
    <div className="grid min-h-56 place-items-center">
      <div className="flex flex-col items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
        <LoaderCircle className="size-7 animate-spin text-brand-500" />
        <span>{label}</span>
      </div>
    </div>
  );
}

export function EmptyBlock({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-4 text-center">
      {icon ? (
        <div className="grid size-12 place-items-center rounded-xl bg-gray-100 text-gray-400 dark:bg-white/5 dark:text-gray-500">
          {icon}
        </div>
      ) : null}
      <div>
        <p className="font-medium text-gray-700 dark:text-gray-200">{title}</p>
        {description ? <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'جست‌وجو…',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative w-full sm:max-w-xs', className)}>
      <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="ps-10"
      />
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'حذف',
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-red-50 text-red-500 dark:bg-red-500/10">
              <TriangleAlert className="size-5" />
            </span>
            {title}
          </DialogTitle>
          {description ? <DialogDescription className="leading-6">{description}</DialogDescription> : null}
        </DialogHeader>
        <DialogFooter className="mt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            انصراف
          </Button>
          <Button type="button" variant="destructive" onClick={() => void onConfirm()} disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  submitLabel,
  saving = false,
  error,
  size = 'lg',
  footerExtra,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  onSubmit: () => void | Promise<void>;
  submitLabel: string;
  saving?: boolean;
  error?: string;
  size?: 'md' | 'lg' | 'xl' | 'full';
  footerExtra?: ReactNode;
}) {
  const sizeClass =
    size === 'full'
      ? 'sm:max-w-[min(1100px,94vw)]'
      : size === 'xl'
        ? 'sm:max-w-4xl'
        : size === 'lg'
          ? 'sm:max-w-3xl'
          : 'sm:max-w-xl';

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) onOpenChange(next); }}>
      <DialogContent className={cn('max-h-[92vh] overflow-y-auto p-0', sizeClass)}>
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white px-6 py-4 pe-14 dark:border-gray-800 dark:bg-[#1E2635]">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
        </div>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void onSubmit();
          }}
        >
          <div className="space-y-5 px-6 py-5">
            {error ? <Notice type="error">{error}</Notice> : null}
            {children}
          </div>
          <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-gray-200 bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-[#1E2635]">
            <div>{footerExtra}</div>
            <div className="flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                انصراف
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <LoaderCircle className="animate-spin" /> : null}
                {submitLabel}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RowActions({
  onEdit,
  onDelete,
  editLabel = 'ویرایش',
  deleteLabel = 'حذف',
  extra,
}: {
  onEdit?: () => void;
  onDelete?: () => void;
  editLabel?: string;
  deleteLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="عملیات">
            <MoreHorizontal />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-40">
        {extra}
        {onEdit ? (
          <DropdownMenuItem onClick={onEdit}>
            <Pencil /> {editLabel}
          </DropdownMenuItem>
        ) : null}
        {onDelete ? (
          <>
            {onEdit || extra ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              <Trash2 /> {deleteLabel}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" onClick={onClick}>
      <Plus /> {children}
    </Button>
  );
}

export function TableCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('gap-0 overflow-hidden p-0 sm:p-0!', className)}>
      {children}
    </Card>
  );
}

export const tableHeadClass = 'px-4 py-3 text-start text-xs font-semibold text-gray-500 dark:text-gray-400';
export const tableCellClass = 'px-4 py-3 align-middle text-sm text-gray-700 dark:text-gray-300';
export const tableRowClass = 'border-t border-gray-100 dark:border-gray-800';

export function useConfirmState() {
  const [target, setTarget] = useState<{ id: string; label?: string } | null>(null);
  return { target, setTarget, clear: () => setTarget(null) };
}
