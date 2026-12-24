'use client';

import { useCallback, useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/admin/ui';
import { Input } from '@/components/admin/ui/input';
import { BASE_PATH } from '@/lib/assets';

export default function AccountSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetch(`${BASE_PATH}/api/admin/session`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.authenticated) {
          router.replace(`${BASE_PATH}/admin/login`);
          return;
        }
        setUser(data.user);
        setEmail(data.user.email);
      })
      .catch(() => router.replace(`${BASE_PATH}/admin/login`))
      .finally(() => setChecking(false));
  }, [router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (newPassword && newPassword !== confirmPassword) {
      setError('تکرار رمز عبور جدید مطابقت ندارد.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/account`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ذخیره تغییرات ناموفق بود.');
      setNotice('اطلاعات حساب به‌روزرسانی شد. برای امنیت، دوباره وارد شوید.');
      setTimeout(() => router.replace(`${BASE_PATH}/admin/login`), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره تغییرات ناموفق بود.');
    } finally {
      setSaving(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-900 px-4 py-10 sm:px-7">
      <div className="mx-auto max-w-3xl">
        <a href={`${BASE_PATH}/admin`} className="mb-7 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary">
          <ArrowRight size={17} /> بازگشت به پنل مدیریت
        </a>
        <section className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0a0a0a] shadow-sm">
          <div className="border-b border-slate-800 bg-slate-950/80 p-6 sm:p-8">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <ShieldCheck size={23} />
            </div>
            <h1 className="text-2xl font-black text-white">تنظیمات حساب مدیر</h1>
            <p className="mt-2 text-sm leading-7 text-slate-500">ایمیل ورود و رمز عبور حساب مدیریت را تغییر دهید. برای تأیید تغییرات، رمز عبور فعلی لازم است.</p>
          </div>
          <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
            {user && (
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-600">
                حساب فعلی: <span dir="ltr" className="font-semibold">{user.email}</span>
              </div>
            )}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700">ایمیل جدید</label>
              <Input
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-slate-700 px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div className="border-t border-slate-800 pt-5">
              <h2 className="mb-4 flex items-center gap-2 font-black"><KeyRound size={17} /> تغییر رمز عبور</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-700">رمز عبور جدید</label>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="حداقل ۱۲ کاراکتر؛ خالی بگذارید تا تغییر نکند"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-700 px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-700">تکرار رمز عبور جدید</label>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="تکرار رمز جدید"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-700 px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>
              </div>
            </div>
            <div className="block space-y-2 border-t border-slate-800 pt-5">
              <label className="block text-sm font-bold text-slate-700">رمز عبور فعلی (برای تأیید تغییرات)</label>
              <Input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-slate-700 px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-red-500/5 px-4 py-3 text-sm text-red-400">{error}</p>
            )}
            {notice && (
              <p role="status" className="rounded-xl bg-emerald-500/5 px-4 py-3 text-sm text-emerald-400">{notice}</p>
            )}
            <div className="rounded-xl bg-amber-500/5 px-4 py-3 text-xs leading-6 text-amber-400">
              پس از ذخیره، همه نشست‌های فعال باطل می‌شوند و باید با اطلاعات جدید دوباره وارد شوید.
            </div>
            <Button disabled={saving} className="w-full">
              {saving ? <LoaderCircle size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
              {saving ? 'در حال ذخیره...' : 'ذخیره اطلاعات حساب'}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
