'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, LoaderCircle, LogOut, Search, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'سوپر ادمین',
  ADMIN: 'ادمین',
  EDITOR: 'ویرایشگر',
};

type AdminUser = Record<string, any>;

export default function UsersPage() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/users`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      setError('بارگذاری کاربران ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => items.filter((u) => {
    const haystack = `${u.email || ''} ${u.name || ''}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [items, query]);

  const remove = async (id: string, email: string) => {
    if (!window.confirm(`کاربر «${email}» حذف شود؟`)) return;
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/users`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('حذف انجام نشد.');
      setItems(items.filter((u) => u.id !== id));
      setNotice('کاربر حذف شد.');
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
          <h1 className="text-2xl font-black text-white">مدیریت کاربران</h1>
          <p className="text-slate-400">حساب‌های مدیر، نقش‌ها و وضعیت فعال/غیرفعال را مدیریت کنید.</p>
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
            <h2 className="font-bold text-white">کاربران</h2>
            <span className="text-xs font-bold text-primary">{filtered.length} مورد</span>
          </div>
          <div className="relative w-full sm:w-full sm:max-w-xs">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو به نام یا ایمیل..."
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex items-center justify-center"><LoaderCircle className="h-8 w-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500">
            <Users size={32} className="mb-3 opacity-50" />
            <p>کاربر پیدا نشد</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((user) => (
              <div key={user.id} className="p-4 flex items-center gap-4 hover:bg-slate-800/50 transition-colors">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white truncate">{user.name || 'بدون نام'}</p>
                  <p className="text-[11px] text-slate-400 truncate" dir="ltr">{user.email}</p>
                </div>
                <span className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                  user.role === 'SUPER_ADMIN' ? 'bg-rose-500/10 text-rose-400' :
                  user.role === 'ADMIN' ? 'bg-amber-500/10 text-amber-400' :
                  'bg-emerald-500/10 text-emerald-400'
                )}>
                  {ROLE_LABELS[user.role] || user.role}
                </span>
                <span className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                  user.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-600/20 text-slate-400'
                )}>
                  {user.active ? 'فعال' : 'غیرفعال'}
                </span>
                <button onClick={() => remove(user.id, user.email)} className="text-slate-400 hover:text-red-400 transition-colors p-1.5" title="حذف">
                  <Trash2 size={16} />
                </button>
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

function X({ size }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18" /><path d="M6 6l12 12" />
    </svg>
  );
}
