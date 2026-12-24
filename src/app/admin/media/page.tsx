'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, LoaderCircle, LogOut, Search, Trash2, FileImage, FileText, Image } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { BASE_PATH } from '@/lib/assets';
import { Input } from '@/components/admin/ui/input';

type MediaItem = Record<string, any>;

const TYPE_LABELS: Record<string, string> = {
  IMAGE: 'تصاویر',
  DOCUMENT: 'سندها',
  VIDEO: 'ویدیوها',
  OTHER: 'سایر',
};

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string>('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url = new URL(`${BASE_PATH}/api/admin/media`, window.location.origin);
      if (typeFilter) url.searchParams.set('type', typeFilter);
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری رسانه‌ها ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((item) => {
    const haystack = `${item.originalName || ''} ${item.storageKey || ''} ${item.mimeType || ''}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [items, query]);

  const formatSize = (bytes?: string | number | null) => {
    if (!bytes) return '—';
    const b = Number(bytes);
    if (b < 1024) return `${b} بایت`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} کیلوبایت`;
    return `${(b / (1024 * 1024)).toFixed(2)} مگابایت`;
  };

  const remove = async (id: string) => {
    if (!window.confirm('فایل حذف شود؟')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/media`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('حذف انجام نشد.');
      setItems(items.filter((item) => item.id !== id));
      setNotice('فایل حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
    } finally {
      setDeletingId('');
    }
  };

  const logout = async () => {
    await fetch(`${BASE_PATH}/api/admin/logout`, { method: 'POST' });
    window.location.replace(`${BASE_PATH}/admin/login`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">مدیریت رسانه‌ها</h1>
          <p className="text-slate-400">فایل‌های بارگذاری‌شده (تصاویر، اسناد، ویدیوها) را مدیریت کنید.</p>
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
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">{error}</div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-[#0a0a0a] shadow-sm overflow-hidden">
        <div className="border-b border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-white">پرونده‌های رسانه‌ای</h2>
            <span className="text-xs font-bold text-primary">{filtered.length} مورد</span>
          </div>
          <div className="flex items-center gap-2 sm:w-full sm:max-w-md">
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm text-slate-300 focus:border-primary focus:outline-none">
              <option value="">همه النوع‌ها</option>
              <option value="IMAGE">تصاویر</option>
              <option value="DOCUMENT">سندها</option>
              <option value="VIDEO">ویدیوها</option>
            </select>
            <div className="relative w-full sm:w-full">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجو..."
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Image size={32} className="mb-3 opacity-50" />
            <p>پرونده‌ای پیدا نشد</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 p-4">
            {filtered.map((item) => {
              const isImage = item.type === 'IMAGE';
              return (
                <div key={item.id} className="group overflow-hidden rounded-xl border border-slate-700 bg-[#0a0a0a] flex flex-col">
                  <div className="relative h-36 overflow-hidden bg-slate-900">
                    {isImage ? (
                      <img src={item.publicUrl} alt={item.originalName || 'تصویر'} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center text-slate-600">
                        <FileText size={24} />
                        <p className="mt-1 text-[10px]">{TYPE_LABELS[item.type] || item.type}</p>
                      </div>
                    )}
                    <button onClick={() => remove(item.id)} disabled={deletingId === item.id} className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 flex items-center justify-center text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity" aria-label="حذف">
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-white truncate" title={item.originalName || ''}>{item.originalName || 'بدون نام'}</p>
                    <p className="mt-1 text-[10px] text-slate-400 truncate">{item.mimeType || ''}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{formatSize(item.fileSize)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

function X({ size }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18" /><path d="M6 6l12 12" />
    </svg>
  );
}
