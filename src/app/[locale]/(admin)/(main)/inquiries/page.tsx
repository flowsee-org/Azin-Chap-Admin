'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive, Check, Eye, FileText, Inbox, Mail, Phone, RefreshCw, Save,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { INQUIRY_STATUS_LABEL, faNumber, formatDateTimeFa } from '@/lib/admin-format';
import {
  ConfirmDialog,
  EmptyBlock,
  LoadingBlock,
  Notice,
  PageHeader,
  RowActions,
  SearchInput,
  TableCard,
  tableCellClass,
  tableHeadClass,
  tableRowClass,
} from '@/components/admin/AdminKit';

type Inquiry = Record<string, any>;

const STATUSES = ['NEW', 'REVIEWED', 'CONTACTED', 'CLOSED', 'SPAM'] as const;
type StatusKey = (typeof STATUSES)[number];

const STATUS_META: Record<StatusKey, { badge: 'info' | 'warning' | 'success' | 'gray' | 'error'; cardClass: string }> = {
  NEW: { badge: 'info', cardClass: 'ring-brand-500/40 bg-brand-50/60 dark:bg-brand-500/10' },
  REVIEWED: { badge: 'warning', cardClass: 'ring-amber-400/60 bg-amber-50/60 dark:bg-amber-500/10' },
  CONTACTED: { badge: 'success', cardClass: 'ring-emerald-400/60 bg-emerald-50/60 dark:bg-emerald-500/10' },
  CLOSED: { badge: 'gray', cardClass: 'ring-gray-400/60 bg-gray-100 dark:bg-white/10' },
  SPAM: { badge: 'error', cardClass: 'ring-red-400/60 bg-red-50/60 dark:bg-red-500/10' },
};

const SOURCE_LABELS: Record<string, string> = {
  QUOTE_MODAL: 'فرم استعلام سریع',
  CONTACT_PAGE: 'صفحه تماس',
  HOME_CONTACT: 'فرم صفحه اصلی',
};

const sourceLabel = (source?: string) => (source ? SOURCE_LABELS[source] || source : '—');

export default function InquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [apiCounts, setApiCounts] = useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [filter, setFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [notes, setNotes] = useState('');
  const [archiveTarget, setArchiveTarget] = useState<Inquiry | null>(null);
  const [archiving, setArchiving] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'دریافت درخواست‌ها انجام نشد.');
      setItems(data.items || []);
      setApiCounts(data.counts || {});
      setTotalCount(Number(data.totalCount || 0));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'دریافت درخواست‌ها انجام نشد.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const counts = useMemo(() => {
    if (items.length === 0) return apiCounts;
    const next: Record<string, number> = {};
    for (const item of items) next[item.status] = (next[item.status] || 0) + 1;
    return next;
  }, [items, apiCounts]);

  const update = async (id: string, patch: Record<string, unknown>, successMessage = 'درخواست به‌روزرسانی شد.') => {
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'به‌روزرسانی درخواست انجام نشد.');
      const updated = data.item || {};
      setItems((current) => current.map((item) => (item.id === id ? { ...item, ...updated } : item)));
      setSelected((current) => (current && current.id === id ? { ...current, ...updated } : current));
      setNotice(successMessage);
      return true;
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'به‌روزرسانی درخواست انجام نشد.');
      return false;
    } finally {
      setBusyId('');
    }
  };

  const openDetail = (item: Inquiry) => {
    setSelected(item);
    setNotes(item.internalNotes || '');
    setError('');
  };

  const saveNotes = async () => {
    if (!selected) return;
    await update(selected.id, { internalNotes: notes }, 'یادداشت داخلی ذخیره شد.');
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: archiveTarget.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'بایگانی درخواست انجام نشد.');
      const id = archiveTarget.id;
      setItems((current) => current.map((entry) => (entry.id === id ? { ...entry, status: 'CLOSED' } : entry)));
      setSelected((current) => (current && current.id === id ? { ...current, status: 'CLOSED' } : current));
      setArchiveTarget(null);
      setNotice('درخواست بایگانی شد و در وضعیت «بسته‌شده» قرار گرفت.');
    } catch (archiveError) {
      setError(archiveError instanceof Error ? archiveError.message : 'بایگانی درخواست انجام نشد.');
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  };

  const filtered = useMemo(() => items.filter((item) => {
    if (filter !== 'ALL' && item.status !== filter) return false;
    if (!query.trim()) return true;
    const haystack = `${item.trackingCode || ''} ${item.fullName || ''} ${item.phoneNumber || ''} ${item.email || ''} ${item.message || ''}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, filter, query]);

  const statCards = [
    { key: 'ALL', label: 'همه درخواست‌ها', value: totalCount || items.length, badge: null },
    ...STATUSES.map((status) => ({
      key: status,
      label: INQUIRY_STATUS_LABEL[status],
      value: counts[status] || 0,
      badge: STATUS_META[status].badge,
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="درخواست‌های استعلام"
        description="همه درخواست‌های ثبت‌شده از فرم‌های وب‌سایت را بررسی، پیگیری و بایگانی کنید."
        icon={<Inbox className="size-6" />}
        actions={
          <Button type="button" variant="outline" onClick={() => void load(true)} disabled={loading || refreshing}>
            <RefreshCw className={refreshing ? 'animate-spin' : ''} /> به‌روزرسانی
          </Button>
        }
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const active = filter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setFilter(card.key)}
              className={`rounded-2xl border border-gray-200 bg-white p-4 text-start transition-all dark:border-gray-800 dark:bg-white/3 ${
                active
                  ? `ring-2 ${card.key !== 'ALL' ? STATUS_META[card.key as StatusKey].cardClass : 'ring-brand-500/40 bg-brand-50/60 dark:bg-brand-500/10'}`
                  : 'hover:border-brand-300 hover:bg-gray-50 dark:hover:border-brand-500/40 dark:hover:bg-white/5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{card.label}</span>
                {card.badge ? <Badge color={card.badge} size="sm">{faNumber(card.value)}</Badge> : null}
              </div>
              <div className="mt-1.5 text-2xl font-bold text-gray-800 dark:text-white/90">{faNumber(card.value)}</div>
            </button>
          );
        })}
      </div>

      <TableCard>
        <div className="flex flex-col gap-4 border-b border-gray-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-gray-800">
          <Tabs value={filter} onValueChange={setFilter} className="w-full lg:w-auto">
            <TabsList variant="line" className="flex-wrap">
              <TabsTrigger value="ALL">همه</TabsTrigger>
              {STATUSES.map((status) => (
                <TabsTrigger key={status} value={status}>
                  {INQUIRY_STATUS_LABEL[status]}
                  <span className="ms-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-500 dark:bg-white/10 dark:text-gray-400">
                    {faNumber(counts[status] || 0)}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="جست‌وجو در کد پیگیری، نام، تلفن یا پیام…"
            className="sm:max-w-sm"
          />
        </div>

        {loading ? (
          <LoadingBlock label="در حال بارگذاری درخواست‌ها…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<Inbox className="size-6" />}
            title="درخواستی پیدا نشد"
            description={query || filter !== 'ALL' ? 'فیلتر یا عبارت جست‌وجو را تغییر دهید.' : 'هنوز درخواستی از وب‌سایت ثبت نشده است.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>کد پیگیری</TableCell>
                  <TableCell isHeader className={tableHeadClass}>مشتری</TableCell>
                  <TableCell isHeader className={tableHeadClass}>منبع</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تاریخ ثبت</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const meta = STATUS_META[(item.status as StatusKey) || 'NEW'] || STATUS_META.NEW;
                  return (
                    <TableRow key={item.id} className={tableRowClass}>
                      <TableCell className={tableCellClass}>
                        <Badge color={meta.badge} size="sm">{INQUIRY_STATUS_LABEL[item.status] || item.status}</Badge>
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        <button
                          type="button"
                          onClick={() => openDetail(item)}
                          className="font-mono text-xs text-brand-600 hover:underline dark:text-brand-400"
                          dir="ltr"
                        >
                          {item.trackingCode}
                        </button>
                      </TableCell>
                      <TableCell className={tableCellClass}>
                        <button type="button" onClick={() => openDetail(item)} className="block text-start">
                          <span className="block font-medium text-gray-800 hover:text-brand-600 dark:text-white/90 dark:hover:text-brand-400">{item.fullName}</span>
                          <span className="mt-0.5 block text-xs text-gray-400" dir="ltr">
                            {item.phoneNumber}{item.email ? ` · ${item.email}` : ''}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className={tableCellClass}>{sourceLabel(item.source)}</TableCell>
                      <TableCell className={tableCellClass}>{formatDateTimeFa(item.submittedAt)}</TableCell>
                      <TableCell className={tableCellClass}>
                        <RowActions
                          onDelete={item.status === 'CLOSED' ? undefined : () => setArchiveTarget(item)}
                          deleteLabel="بایگانی"
                          extra={
                            <button
                              type="button"
                              onClick={() => openDetail(item)}
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                            >
                              <Eye className="size-4" /> مشاهده جزئیات
                            </button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
          {faNumber(filtered.length)} درخواست از {faNumber(totalCount || items.length)} درخواست نمایش داده می‌شود
        </div>
      </TableCard>

      <Dialog open={Boolean(selected)} onOpenChange={(next) => { if (!next) setSelected(null); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  جزئیات درخواست استعلام
                  <Badge color={(STATUS_META[(selected.status as StatusKey) || 'NEW'] || STATUS_META.NEW).badge} size="sm">
                    {INQUIRY_STATUS_LABEL[selected.status] || selected.status}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  کد پیگیری: <span className="font-mono" dir="ltr">{selected.trackingCode}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">نام مشتری</div>
                  <div className="mt-1 text-sm font-medium text-gray-800 dark:text-white/90">{selected.fullName}</div>
                </div>
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">تلفن</div>
                  <a href={`tel:${selected.phoneNumber}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400" dir="ltr">
                    <Phone className="size-3.5" /> {selected.phoneNumber}
                  </a>
                </div>
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">ایمیل</div>
                  {selected.email ? (
                    <a href={`mailto:${selected.email}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400" dir="ltr">
                      <Mail className="size-3.5" /> {selected.email}
                    </a>
                  ) : (
                    <div className="mt-1 text-sm text-gray-400">—</div>
                  )}
                </div>
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">منبع و تاریخ ثبت</div>
                  <div className="mt-1 text-sm font-medium text-gray-800 dark:text-white/90">{sourceLabel(selected.source)}</div>
                  <div className="mt-0.5 text-xs text-gray-400">{formatDateTimeFa(selected.submittedAt)}</div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">متن پیام مشتری</div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-gray-300">{selected.message || '—'}</p>
              </div>

              {Array.isArray(selected.attachments) && selected.attachments.length > 0 ? (
                <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">فایل‌های ضمیمه</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.attachments.map((attachment: any) => (attachment.media?.publicUrl ? (
                      <a
                        key={attachment.id}
                        href={resolveAssetUrl(attachment.media.publicUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex max-w-full items-center gap-3 rounded-xl border border-gray-200 p-2.5 text-xs font-medium text-brand-600 transition-colors hover:border-brand-400 dark:border-gray-800 dark:text-brand-400"
                      >
                        {attachment.media.mimeType?.startsWith('image/') ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveAssetUrl(attachment.media.publicUrl)}
                            alt={attachment.media.originalName || 'فایل ضمیمه'}
                            className="h-14 w-16 rounded-lg bg-gray-100 object-contain dark:bg-white/5"
                          />
                        ) : (
                          <span className="grid h-14 w-16 shrink-0 place-items-center rounded-lg bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
                            <FileText className="size-5" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block max-w-44 truncate">{attachment.media.originalName || 'مشاهده فایل'}</span>
                          <span className="mt-1 block text-[10px] font-normal text-gray-400" dir="ltr">{attachment.media.mimeType || 'فایل ضمیمه'}</span>
                        </span>
                      </a>
                    ) : null))}
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <div className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">وضعیت پیگیری</div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((status) => (
                    <Button
                      key={status}
                      type="button"
                      size="xs"
                      variant={selected.status === status ? 'default' : 'outline'}
                      disabled={busyId === selected.id}
                      onClick={() => void update(selected.id, { status }, 'وضعیت درخواست به‌روزرسانی شد.')}
                    >
                      {INQUIRY_STATUS_LABEL[status]}
                    </Button>
                  ))}
                </div>
                {selected.status !== 'CLOSED' ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    className="mt-3"
                    disabled={busyId === selected.id}
                    onClick={() => setArchiveTarget(selected)}
                  >
                    <Archive /> بایگانی درخواست
                  </Button>
                ) : null}
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <label htmlFor="inquiry-notes" className="mb-2 block text-xs font-semibold text-gray-500 dark:text-gray-400">
                  یادداشت داخلی
                </label>
                <Textarea
                  id="inquiry-notes"
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="یادداشت‌های پیگیری تیم فروش یا پشتیبانی…"
                />
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setSelected(null)}>
                    بستن
                  </Button>
                  <Button type="button" onClick={() => void saveNotes()} disabled={busyId === selected.id}>
                    {busyId === selected.id ? null : <Save />} ذخیره یادداشت
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(next) => { if (!next) setArchiveTarget(null); }}
        title="بایگانی درخواست؟"
        description={archiveTarget ? `درخواست «${archiveTarget.trackingCode}» بایگانی می‌شود و وضعیت آن به «بسته‌شده» تغییر می‌کند. رکورد حذف نمی‌شود و در بخش بسته‌شده‌ها قابل مشاهده است.` : undefined}
        confirmLabel="بایگانی"
        loading={archiving}
        onConfirm={confirmArchive}
      />
    </div>
  );
}
