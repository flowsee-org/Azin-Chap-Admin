'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, Check, FileText, Inbox, LoaderCircle, LogOut, Mail, Phone, RefreshCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BASE_PATH, resolveAssetUrl } from '@/lib/assets';
import { Input } from '@/components/ui/input';

const STATUSES = ['NEW', 'REVIEWED', 'CONTACTED', 'CLOSED', 'SPAM'] as const;
const STATUS_META: Record<string, { label: string; className: string; dot: string }> = {
  NEW: { label: 'جدید', className: 'bg-sky-500/10 text-sky-400', dot: 'bg-sky-500' },
  REVIEWED: { label: 'بررسی‌شده', className: 'bg-amber-500/10 text-amber-400', dot: 'bg-amber-500' },
  CONTACTED: { label: 'تماس گرفته شد', className: 'bg-emerald-500/10 text-emerald-400', dot: 'bg-emerald-500' },
  CLOSED: { label: 'بسته‌شده', className: 'bg-slate-100 text-gray-500 dark:text-slate-600', dot: 'bg-slate-400' },
  SPAM: { label: 'هرزنامه', className: 'bg-rose-500/10 text-rose-400', dot: 'bg-rose-500' },
};

type Inquiry = Record<string, any>;

export default function InquiriesPage() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalCount, setTotalCount] = useState(0);
  const [filter, setFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
      setCounts(data.counts || {});
      setTotalCount(data.totalCount || 0);
    } catch {
      setError('دریافت درخواست‌ها انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const update = async (id: string, patch: Record<string, unknown>) => {
    setBusyId(id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      });
      if (!res.ok) throw new Error('به‌روزرسانی انجام نشد.');
      const data = await res.json();
      setItems((current) => current.map((item) => item.id === id ? { ...item, ...data.item } : item));
      setSelected((current) => (current && current.id === id ? { ...current, ...data.item } : current));
      setNotice('درخواست به‌روزرسانی شد.');
    } catch {
      setError('به‌روزرسانی انجام نشد.');
    } finally {
      setBusyId('');
    }
  };

  const archive = async (item: Inquiry) => {
    if (!window.confirm('بایگانی شود؟')) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/inquiries`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      });
      if (!res.ok) throw new Error('بایگانی انجام نشد.');
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, status: 'CLOSED' } : entry));
      setNotice('درخواست بایگانی شد.');
    } catch {
      setError('بایگانی انجام نشد.');
    } finally {
      setBusyId('');
    }
  };

  const formatDate = (value: string) => {
    try { return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); } catch { return value; }
  };

  const filtered = useMemo(() => items.filter((item) => {
    if (filter !== 'ALL' && item.status !== filter) return false;
    if (!query.trim()) return true;
    const haystack = `${item.trackingCode} ${item.fullName} ${item.phoneNumber} ${item.email || ''} ${item.message}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [items, filter, query]);

  const logout = async () => {
    await fetch(`${BASE_PATH}/api/admin/logout`, { method: 'POST' });
    window.location.replace(`${BASE_PATH}/admin/login`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-white/90">صندوق درخواست‌های استعلام</h1>
          <p className="text-gray-500 dark:text-slate-400">همه درخواست‌های ثبت‌شده از فرم‌های وب‌سایت در این بخش نگهداری می‌شوند.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={logout} variant="outline" className="w-auto">
            <LogOut size={16} /> خروج
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-emerald-400 hover:text-emerald-300"><X size={16} /></button>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button onClick={() => void load()} disabled={loading} className="text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white/90 transition-colors px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> به‌روزرسانی
        </button>
        <div className="flex items-center gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-2 text-sm text-gray-600 dark:text-slate-300 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none">
            <option value="ALL">همه درخواست‌ها ({totalCount})</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{STATUS_META[status].label} ({counts[status] || 0})</option>
            ))}
          </select>
          <div className="relative w-full sm:w-full sm:max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو..." className="pl-10" />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <button className="rounded-2xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-4 text-right transition-colors hover:border-brand-500/50">
          <div className="text-xs font-medium text-gray-500 dark:text-slate-400">همه درخواست‌ها</div>
          <div className="mt-1 text-2xl font-black text-gray-800 dark:text-white/90">{totalCount}</div>
        </button>
        {STATUSES.map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={cn(
              'rounded-2xl border p-4 text-right transition-colors',
              filter === status
                ? `border-brand-500/40 bg-brand-50 dark:bg-brand-500/5 ${STATUS_META[status].className}`
                : 'border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 hover:bg-gray-50 dark:hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800/50'
            )}
          >
            <div className="text-xs font-medium text-gray-500 dark:text-slate-400">{STATUS_META[status].label}</div>
            <div className="mt-1 text-2xl font-black text-gray-800 dark:text-white/90">{counts[status] || 0}</div>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/3 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 dark:border-gray-800 p-4">
          <div className="text-xs text-gray-500 dark:text-slate-400">{filtered.length} درخواست نمایش داده می‌شود</div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400 dark:text-slate-500">
            <Inbox size={32} className="mb-3 opacity-50" />
            <p>درخواستی پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {filtered.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META.NEW;
              return (
                <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-100 dark:hover:bg-gray-100 dark:bg-slate-800/50 transition-colors">
                  <button onClick={() => { setSelected(item); setNotes(item.internalNotes || ''); }} className="flex-1 text-right min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.className}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                      <span className="font-mono text-[11px] text-gray-500 dark:text-slate-400" dir="ltr">{item.trackingCode}</span>
                      <span className="text-[11px] text-gray-500 dark:text-slate-400">{formatDate(item.submittedAt)}</span>
                    </div>
                    <p className="mt-1.5 truncate text-sm font-bold text-gray-700 dark:text-slate-200">{item.fullName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-gray-400 dark:text-slate-500" dir="ltr">{item.phoneNumber}{item.email ? ` · ${item.email}` : ''}</p>
                  </button>
                  <div className="flex items-center gap-2">
                    <select
                      value={item.status}
                      disabled={busyId === item.id}
                      onChange={(e) => void update(item.id, { status: e.target.value })}
                      className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-2.5 py-2 text-xs font-bold text-gray-500 dark:text-slate-600"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>{STATUS_META[status].label}</option>
                      ))}
                    </select>
                    <button onClick={() => archive(item)} disabled={busyId === item.id} className="h-9 w-9 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-500 dark:text-slate-400 hover:border-brand-500/30 hover:bg-brand-50 dark:bg-brand-500/5 hover:text-brand-600 dark:text-brand-400 transition-colors" aria-label="بایگانی">
                      <Archive size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-3 sm:p-6" role="dialog" aria-modal="true"
        >
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white dark:bg-white/3 border border-gray-200 dark:border-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 p-5 sm:p-7">
              <div>
                <h2 className="font-bold text-gray-800 dark:text-white/90">جزئیات درخواست استعلام</h2>
                <p className="mt-1 font-mono text-[11px] text-gray-500 dark:text-slate-400" dir="ltr">{selected.trackingCode}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white/90"><X size={18} /></button>
            </div>
            <div className="max-h-[72vh] overflow-y-auto p-5 sm:p-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-3.5">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">نام</div>
                  <div className="mt-1 text-sm font-bold text-gray-800 dark:text-white/90">{selected.fullName}</div>
                </div>
                <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-3.5">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">تلفن</div>
                  <a href={`tel:${selected.phoneNumber}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 dark:text-brand-400" dir="ltr"><Phone size={13} />{selected.phoneNumber}</a>
                </div>
                <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-3.5">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">ایمیل</div>
                  {selected.email ? (
                    <a href={`mailto:${selected.email}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 dark:text-brand-400" dir="ltr"><Mail size={13} />{selected.email}</a>
                  ) : (
                    <div className="mt-1 text-sm font-bold text-gray-400 dark:text-slate-500">—</div>
                  )}
                </div>
                <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-3.5">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">منبع</div>
                  <div className="mt-1 text-sm font-bold text-gray-800 dark:text-white/90">{itemSourceLabel(selected.source) || selected.source}</div>
                </div>
                <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-3.5">
                  <div className="text-[11px] text-gray-500 dark:text-slate-400">تاریخ ثبت</div>
                  <div className="mt-1 text-sm font-bold text-gray-800 dark:text-white/90">{formatDate(selected.submittedAt)}</div>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-4">
                <div className="mb-2 text-[11px] font-bold text-gray-500 dark:text-slate-400">متن پیام مشتری</div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600 dark:text-slate-300">{selected.message}</p>
              </div>

              {selected.attachments && selected.attachments.length > 0 && (
                <div className="mt-4 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-4">
                  <div className="mb-2 text-[11px] font-bold text-gray-500 dark:text-slate-400">فایل‌های ضمیمه</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.attachments.map((attachment: any) => attachment.media?.publicUrl ? (
                      <a key={attachment.id} href={attachment.media.publicUrl} target="_blank" rel="noreferrer" className="flex max-w-full items-center gap-3 rounded-lg border border-gray-300 dark:border-gray-700 p-2.5 text-xs font-bold text-brand-600 dark:text-brand-400 hover:border-brand-500/40">
                        {attachment.media.mimeType?.startsWith('image/') ? (
                          <img src={resolveAssetUrl(attachment.media.publicUrl)} alt={attachment.media.originalName || 'فایل ضمیمه'} className="h-14 w-16 rounded-lg bg-gray-100 dark:bg-slate-900 object-contain" />
                        ) : (
                          <span className="grid h-14 w-16 shrink-0 place-items-center rounded-lg bg-gray-100 dark:bg-slate-900 text-gray-500 dark:text-slate-600"><FileText size={20} /></span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate">{attachment.media.originalName || 'مشاهده فایل'}</span>
                          <span className="mt-1 block text-[10px] font-normal text-gray-400 dark:text-slate-500">{attachment.media.mimeType || 'فایل ضمیمه'}</span>
                        </span>
                      </a>
                    ) : null)}
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 p-4">
                <div className="mb-2 text-[11px] font-bold text-gray-500 dark:text-slate-400">وضعیت درخواست</div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((status) => (
                    <button key={status} type="button" onClick={() => void update(selected.id, { status })} disabled={busyId === selected.id} className={`rounded-lg px-3 py-2 text-xs font-bold transition ${selected.status === status ? 'bg-brand-500 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-600 hover:bg-gray-200 dark:hover:bg-slate-700'}`}>
                      {STATUS_META[status].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <label className="block text-[11px] font-bold text-gray-500 dark:text-slate-400">یادداشت داخلی</label>
                <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full resize-y rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-white/3 px-3 py-3 text-sm leading-7 focus:border-brand-300 dark:focus:border-brand-500/40 focus:outline-none" />
                <button type="button" onClick={async () => { await update(selected.id, { internalNotes: notes }); setSelected(null); }} disabled={busyId === selected.id} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">
                  {busyId === selected.id ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />} ذخیره یادداشت و بسته شدن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}


function itemSourceLabel(source: string) {
  const labels: Record<string, string> = {
    QUOTE_MODAL: 'فرم استعلام سریع',
    CONTACT_PAGE: 'صفحه تماس',
    HOME_CONTACT: 'فرم صفحه اصلی',
  };
  return labels[source] || source;
}

