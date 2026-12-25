'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, UserCog, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { BASE_PATH } from '@/lib/assets';
import { ROLE_LABEL, ROLE_OPTIONS, formatDateTimeFa } from '@/lib/admin-format';
import {
  AddButton,
  ConfirmDialog,
  EmptyBlock,
  FormDialog,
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
import { FieldGrid, FormSection, SelectField, SwitchField, TextField } from '@/components/admin/FormFields';

type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type Form = {
  name: string;
  email: string;
  role: string;
  active: boolean;
  password: string;
  confirmPassword: string;
};

const emptyForm = (): Form => ({
  name: '', email: '', role: 'EDITOR', active: true, password: '', confirmPassword: '',
});

const ROLE_COLOR: Record<string, 'error' | 'warning' | 'success'> = {
  SUPER_ADMIN: 'error',
  ADMIN: 'warning',
  EDITOR: 'success',
};

export default function UsersPage() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [currentRole, setCurrentRole] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/users`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'بارگذاری کاربران انجام نشد.');
      setItems(data.items || []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'بارگذاری کاربران انجام نشد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    fetch(`${BASE_PATH}/api/admin/session`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setCurrentUserId(String(data.user.id || ''));
          setCurrentRole(String(data.user.role || ''));
        }
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const isSuperAdmin = currentRole === 'SUPER_ADMIN';

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const needle = query.trim().toLowerCase();
    return items.filter((user) => `${user.name || ''} ${user.email || ''} ${ROLE_LABEL[user.role] || user.role}`.toLowerCase().includes(needle));
  }, [items, query]);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditing(user);
    setError('');
    setForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'EDITOR',
      active: user.active !== false,
      password: '',
      confirmPassword: '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) { setError('نام کاربر الزامی است.'); return; }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) { setError('ایمیل معتبر وارد کنید.'); return; }
    if (!editing && form.password.length < 12) { setError('رمز عبور باید حداقل ۱۲ کاراکتر باشد.'); return; }
    if (form.password && form.password.length < 12) { setError('رمز عبور باید حداقل ۱۲ کاراکتر باشد.'); return; }
    if (form.password && form.password !== form.confirmPassword) { setError('تکرار رمز عبور مطابقت ندارد.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        active: form.active,
      };
      if (editing) payload.id = editing.id;
      if (form.password) payload.password = form.password;
      const res = await fetch(`${BASE_PATH}/api/admin/users`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'ذخیره کاربر انجام نشد.');
      setOpen(false);
      setEditing(null);
      setNotice(editing ? 'تغییرات کاربر ذخیره شد.' : 'کاربر جدید اضافه شد.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'ذخیره کاربر انجام نشد.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`${BASE_PATH}/api/admin/users`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'حذف کاربر انجام نشد.');
      setDeleteTarget(null);
      setNotice('کاربر حذف شد.');
      await load();
    } catch (deleteError) {
      setDeleteTarget(null);
      setError(deleteError instanceof Error ? deleteError.message : 'حذف کاربر انجام نشد.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="کاربران پنل"
        description="حساب‌های مدیران پنل، نقش‌ها و وضعیت فعال یا غیرفعال بودن آن‌ها را مدیریت کنید."
        icon={<Users className="size-6" />}
        actions={isSuperAdmin ? <AddButton onClick={openCreate}>کاربر جدید</AddButton> : undefined}
      />

      {notice ? <Notice type="success" onClose={() => setNotice('')}>{notice}</Notice> : null}
      {error && !open ? <Notice type="error" onClose={() => setError('')}>{error}</Notice> : null}
      {!loading && currentRole && !isSuperAdmin ? (
        <Notice type="warning" title="دسترسی محدود">
          فقط سوپر ادمین می‌تواند کاربران را ایجاد، ویرایش یا حذف کند. فهرست کاربران را می‌توانید مشاهده کنید.
        </Notice>
      ) : null}

      <TableCard>
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <SearchInput value={query} onChange={setQuery} placeholder="جست‌وجو بر اساس نام، ایمیل یا نقش…" />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {filtered.length.toLocaleString('fa-IR')} کاربر از {items.length.toLocaleString('fa-IR')} کاربر
          </p>
        </div>
        {loading ? (
          <LoadingBlock label="در حال بارگذاری کاربران…" />
        ) : filtered.length === 0 ? (
          <EmptyBlock
            icon={<UserCog className="size-6" />}
            title="کاربری پیدا نشد"
            description="کاربر جدیدی به پنل اضافه کنید یا عبارت جست‌وجو را تغییر دهید."
            action={isSuperAdmin ? <AddButton onClick={openCreate}>کاربر جدید</AddButton> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-white/3">
                  <TableCell isHeader className={tableHeadClass}>کاربر</TableCell>
                  <TableCell isHeader className={tableHeadClass}>نقش</TableCell>
                  <TableCell isHeader className={tableHeadClass}>وضعیت</TableCell>
                  <TableCell isHeader className={tableHeadClass}>آخرین ورود</TableCell>
                  <TableCell isHeader className={tableHeadClass}>تاریخ ایجاد</TableCell>
                  <TableCell isHeader className={`${tableHeadClass} w-16`}>عملیات</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user) => (
                  <TableRow key={user.id} className={tableRowClass}>
                    <TableCell className={tableCellClass}>
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                          <ShieldCheck className="size-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-800 dark:text-white/90">
                            {user.name || 'بدون نام'}
                            {user.id === currentUserId ? <span className="ms-2 text-xs font-normal text-gray-400">(شما)</span> : null}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400" dir="ltr">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={ROLE_COLOR[user.role] || 'gray'} size="sm">{ROLE_LABEL[user.role] || user.role}</Badge>
                    </TableCell>
                    <TableCell className={tableCellClass}>
                      <Badge color={user.active !== false ? 'success' : 'gray'} size="sm">{user.active !== false ? 'فعال' : 'غیرفعال'}</Badge>
                    </TableCell>
                    <TableCell className={tableCellClass}>{formatDateTimeFa(user.lastLoginAt)}</TableCell>
                    <TableCell className={tableCellClass}>{formatDateTimeFa(user.createdAt)}</TableCell>
                    <TableCell className={tableCellClass}>
                      {isSuperAdmin ? (
                        <RowActions
                          onEdit={() => openEdit(user)}
                          onDelete={user.id === currentUserId ? undefined : () => setDeleteTarget(user)}
                        />
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </TableCard>

      <FormDialog
        open={open}
        onOpenChange={(next) => { if (!next) { setOpen(false); setEditing(null); } }}
        title={editing ? 'ویرایش کاربر' : 'افزودن کاربر جدید'}
        description={editing ? `حساب «${editing.email}» را ویرایش می‌کنید.` : 'حساب جدیدی برای دسترسی به پنل مدیریت ایجاد کنید.'}
        onSubmit={save}
        submitLabel={editing ? 'ذخیره تغییرات' : 'افزودن کاربر'}
        saving={saving}
        error={error}
        size="lg"
      >
        <div className="space-y-4">
          <FieldGrid cols={2}>
            <TextField label="نام و نام خانوادگی" required value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
            <TextField label="ایمیل" required type="email" dir="ltr" autoComplete="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
          </FieldGrid>
          <FieldGrid cols={2}>
            <SelectField label="نقش" value={form.role} onChange={(value) => setForm({ ...form, role: value })} options={ROLE_OPTIONS} />
            <SwitchField
              label="حساب فعال"
              description="حساب‌های غیرفعال امکان ورود به پنل ندارند."
              checked={form.active}
              onChange={(checked) => setForm({ ...form, active: checked })}
            />
          </FieldGrid>
          <FormSection
            title={editing ? 'تغییر رمز عبور' : 'رمز عبور'}
            description={editing ? 'برای عدم تغییر رمز عبور، این بخش را خالی بگذارید.' : 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.'}
          >
            <FieldGrid cols={2}>
              <TextField
                label={editing ? 'رمز عبور جدید' : 'رمز عبور'}
                required={!editing}
                type="password"
                dir="ltr"
                autoComplete="new-password"
                minLength={12}
                value={form.password}
                onChange={(value) => setForm({ ...form, password: value })}
                placeholder="حداقل ۱۲ کاراکتر"
              />
              <TextField
                label="تکرار رمز عبور"
                required={Boolean(form.password) || !editing}
                type="password"
                dir="ltr"
                autoComplete="new-password"
                minLength={12}
                value={form.confirmPassword}
                onChange={(value) => setForm({ ...form, confirmPassword: value })}
              />
            </FieldGrid>
          </FormSection>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => { if (!next) setDeleteTarget(null); }}
        title="حذف کاربر؟"
        description={deleteTarget ? `حساب «${deleteTarget.email}» حذف می‌شود و دیگر امکان ورود به پنل نخواهد داشت.` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
