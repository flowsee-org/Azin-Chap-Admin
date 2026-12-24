'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, LoaderCircle, LogOut, Globe2, X } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

export default function SiteContentPage() {
  const [items, setItems] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/site-content`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری محتوای سایت ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async (key: string, value: string) => {
    setSaving(true);
    setError('');
    try {
      let parsed: any = value;
      try { parsed = JSON.parse(value); } catch { parsed = value; }
      const res = await fetch(`${BASE_PATH}/api/admin/site-content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, data: parsed }),
      });
      if (!res.ok) throw new Error('ذخیره انجام نشد.');
      setNotice('محتوا ذخیره شد.');
      setEditingKey(null);
      await load();
    } catch {
      setError('ذخیره انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (key: string) => {
    if (!window.confirm('حذف شود؟')) return;
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/site-content`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      if (!res.ok) throw new Error('حذف انجام نشد.');
      setItems(items.filter((i) => i.key !== key));
      setNotice('حذف شد.');
    } catch {
      setError('حذف انجام نشد.');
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
          <h1 className="text-2xl font-black text-white">محتوای سایت</h1>
          <p className="text-slate-400">محتواهای قابل ویرایش سایت را مدیریت کنید.</p>
        </div>
        <Button onClick={logout} variant="outline" className="w-auto">
          <LogOut size={16} /> خروج
        </Button>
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
        <div className="border-b border-slate-800 p-4">
          <h2 className="font-bold text-white">محتوای سایت (CMS)</h2>
          <p className="text-[11px] text-slate-400 mt-1">محتواهای JSON که بر محتوای استاتیک لایه می‌شوند.</p>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : items.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Globe2 size={32} className="mb-3 opacity-50" />
            <p>محتوا پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {items.map((item) => (
              <div key={item.key} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate" title={item.key}>{item.key}</p>
                  <p className="text-[11px] text-slate-400 truncate" dir="ltr">{typeof item.data === 'string' ? item.data : JSON.stringify(item.data).slice(0, 100)}</p>
                </div>
                {editingKey === item.key ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-[#0a0a0a] px-3 py-2 text-sm text-slate-300 focus:border-primary focus:outline-none w-64"
                      dir="ltr"
                    />
                    <button onClick={() => save(item.key, editValue)} disabled={saving} className="px-3 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors">
                      {saving ? 'ذخیره...' : 'ذخیره'}
                    </button>
                    <button onClick={() => setEditingKey(null)} className="text-slate-400 hover:text-white p-1">لغو</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditingKey(item.key); setEditValue(typeof item.data === 'string' ? item.data : JSON.stringify(item.data, null, 2)); }} className="text-slate-400 hover:text-primary transition-colors p-1.5" title="ویرایش">
                      <Globe2 size={16} />
                    </button>
                    <button onClick={() => remove(item.key)} className="text-slate-400 hover:text-red-400 transition-colors p-1.5" title="حذف">
                      <X size={16} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}
