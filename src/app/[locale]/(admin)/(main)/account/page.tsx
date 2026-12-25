'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AtSign, Save, ShieldCheck, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BASE_PATH } from '@/lib/assets';
import { ROLE_LABEL } from '@/lib/admin-format';
import { LoadingBlock, Notice, PageHeader } from '@/components/admin/AdminKit';
import { FieldGrid, FormSection, TextField } from '@/components/admin/FormFields';

type SessionUser = { id: string; name?: string | null; email?: string | null; role?: string | null };

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/session`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.authenticated || !data?.user) {
        router.replace('/login');
        return;
      }
      setUser(data.user);
      setEmail(data.user.email || '');
    } catch {
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void loadSession(); }, [loadSession]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('ایمیل معتبر وارد کنید.');
      return;
    }
    if (!currentPassword) {
      setError('برای تأیید تغییرات، رمز عبور فعلی را وارد کنید.');
      return;
    }
    if (newPassword && newPassword.length < 12) {
      setError('رمز عبور جدید باید حداقل ۱۲ کاراکتر داشته باشد.');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setError('تکرار رمز عبور جدید مطابقت ندارد.');
      return;
    }
    if (!newPassword && email.trim().toLowerCase() === (user?.email || '').toLowerCase()) {
      setError('ایمیل یا رمز عبور جدیدی وارد کنید.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/account`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          currentPassword,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'به‌روزرسانی حساب انجام نشد.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('اطلاعات حساب به‌روزرسانی شد. برای امنیت، همه نشست‌های فعال باطل شدند و باید دوباره وارد شوید.');
      window.setTimeout(() => {
        window.location.replace('/login');
      }, 1800);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'به‌روزرسانی حساب انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="حساب کاربری"
          description="اطلاعات حساب مدیر، ایمیل ورود و رمز عبور را مدیریت کنید."
          icon={<UserRound className="size-6" />}
        />
        <Card><LoadingBlock label="در حال دریافت اطلاعات حساب…" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="حساب کاربری"
        description="اطلاعات حساب مدیر، ایمیل ورود و رمز عبور را مدیریت کنید."
        icon={<UserRound className="size-6" />}
      />

      {notice ? <Notice type="success" title="تغییرات ذخیره شد">{notice}</Notice> : null}
      {error ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-brand-500" /> حساب فعلی
            </CardTitle>
            <CardDescription>اطلاعات نشست فعال شما در پنل مدیریت</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <UserRound className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-gray-800 dark:text-white/90">{user?.name || 'بدون نام'}</p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-400" dir="ltr">{user?.email || '—'}</p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5 text-sm dark:border-gray-800">
              <span className="text-gray-500 dark:text-gray-400">نقش</span>
              <Badge color={user?.role === 'SUPER_ADMIN' ? 'error' : user?.role === 'ADMIN' ? 'warning' : 'success'} size="sm">
                {ROLE_LABEL[user?.role || ''] || user?.role || '—'}
              </Badge>
            </div>
            <Notice type="warning" title="توجه">
              با ذخیره تغییرات، همه نشست‌های فعال شما در پنل باطل می‌شود و باید با ایمیل و رمز عبور جدید دوباره وارد شوید. این رمز عبور در پنل قدیمی نیز اعمال می‌شود.
            </Notice>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>ویرایش اطلاعات ورود</CardTitle>
            <CardDescription>ایمیل ورود را تغییر دهید یا رمز عبور جدیدی تعیین کنید.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(event) => void submit(event)} className="space-y-5">
              <FormSection title="اطلاعات حساب" description="ایمیل جدید برای ورود به پنل استفاده خواهد شد.">
                <FieldGrid cols={2}>
                  <TextField
                    label="نام و نام خانوادگی"
                    value={user?.name || ''}
                    onChange={() => undefined}
                    disabled
                    hint="تغییر نام توسط سوپر ادمین از بخش کاربران انجام می‌شود."
                  />
                  <TextField
                    label="ایمیل ورود"
                    required
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={email}
                    onChange={setEmail}
                  />
                </FieldGrid>
              </FormSection>

              <FormSection title="تغییر رمز عبور" description="اگر نمی‌خواهید رمز عبور را تغییر دهید، فیلدهای رمز جدید را خالی بگذارید.">
                <FieldGrid cols={2}>
                  <div className="relative">
                    <TextField
                      label="رمز عبور جدید"
                      type="password"
                      dir="ltr"
                      autoComplete="new-password"
                      minLength={12}
                      value={newPassword}
                      onChange={setNewPassword}
                      placeholder="حداقل ۱۲ کاراکتر"
                      hint="برای تغییر ندادن رمز، خالی بگذارید."
                    />
                  </div>
                  <TextField
                    label="تکرار رمز عبور جدید"
                    type="password"
                    dir="ltr"
                    autoComplete="new-password"
                    minLength={12}
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    disabled={!newPassword}
                  />
                </FieldGrid>
              </FormSection>

              <FormSection title="تأیید هویت" description="برای اعمال هرگونه تغییر، رمز عبور فعلی الزامی است.">
                <div className="max-w-sm">
                  <TextField
                    label="رمز عبور فعلی"
                    required
                    type="password"
                    dir="ltr"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                  />
                </div>
              </FormSection>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? null : <Save />}
                  {saving ? 'در حال ذخیره…' : 'ذخیره اطلاعات حساب'}
                </Button>
                <span className="flex items-center gap-1.5 text-xs text-gray-400">
                  <AtSign className="size-3.5" /> پس از ذخیره به صفحه ورود منتقل می‌شوید.
                </span>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
