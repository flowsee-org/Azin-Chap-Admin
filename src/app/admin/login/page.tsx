'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/admin/session`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.authenticated) {
          router.replace(`${BASE_PATH}/admin`);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'ورود ناموفق بود.');
      }
      window.location.replace(`${BASE_PATH}/admin`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0a0a0a]">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0a0a0a] p-8 shadow-2xl sm:p-10"
    >
      <div className="mb-8 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-white">
          <ShieldCheck size={24} />
        </div>
        <div>
          <p className="text-xs font-bold tracking-[.18em] text-primary">AZIN CHAP</p>
          <h1 className="mt-1 text-xl font-black text-white">مدیریت محتوای وب‌سایت</h1>
        </div>
      </div>
      <p className="mb-7 text-sm leading-7 text-slate-400">
        برای ورود به پنل مدیریت، اطلاعات حساب کاربری خود را وارد کنید.
      </p>
      <div className="space-y-5">
        <div>
          <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-300">
            ایمیل مدیر
          </label>
          <Input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            dir="ltr"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@example.com"
          />
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-slate-300">
            رمز عبور
          </label>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••••••"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? <LoaderCircle className="animate-spin" size={16} /> : <ShieldCheck size={16} />}
          ورود امن به پنل
        </Button>
      </div>
      <p className="mt-7 text-center text-[11px] text-slate-500">دسترسی فقط برای کاربران مجاز</p>
    </form>
  );
}
