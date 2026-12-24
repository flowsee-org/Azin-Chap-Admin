import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin, hashPassword } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);

const jsonSafe = (value: unknown): unknown => {
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = jsonSafe(val);
    }
    return result;
  }
  return value;
};

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();
    const users = await prisma.adminUser.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, name: true, role: true, active: true, lastLoginAt: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json(jsonSafe({ items: users }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت کاربران انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'فقط سوپر ادمین می‌تواند کاربر جدید بسازد.' }, { status: 403 });
    }
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const email = text(body.email, 255).toLowerCase();
    const name = text(body.name, 180);
    const password = String(body.password ?? '');
    const role = body.role || 'EDITOR';
    if (!/^\S+@\S+\.\S+$/.test(email) || !name || password.length < 12 || password.length > 256) {
      return NextResponse.json({ error: 'ایمیل، نام و رمز عبور (حداقل ۱۲ کاراکتر) معتبر وارد کنید.' }, { status: 400 });
    }
    if (!['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role)) {
      return NextResponse.json({ error: 'نقش معتبر نیست.' }, { status: 400 });
    }
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) return NextResponse.json({ error: 'این ایمیل قبلاً ثبت شده است.' }, { status: 409 });
    const user = await prisma.adminUser.create({
      data: { email, name, passwordHash: await hashPassword(password), role },
      select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'AdminUser', entityId: user.id, summary: `Created admin user: ${email}` } });
    return NextResponse.json({ item: jsonSafe(user) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ایجاد کاربر انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'فقط سوپر ادمین می‌تواند تغییر دهد.' }, { status: 403 });
    }
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه کاربر الزامی است.' }, { status: 400 });
    const user = await prisma.adminUser.findUnique({ where: { id } });
    if (!user) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });
    const data: Record<string, unknown> = {};
    if (body.email !== undefined) {
      const email = text(body.email, 255).toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'ایمیل معتبر نیست.' }, { status: 400 });
      data.email = email;
    }
    if (body.name !== undefined) data.name = text(body.name, 180) || user.name;
    if (body.role !== undefined) {
      if (!['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(body.role)) return NextResponse.json({ error: 'نقش معتبر نیست.' }, { status: 400 });
      data.role = body.role;
    }
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.password) {
      const password = String(body.password);
      if (password.length < 12 || password.length > 256) return NextResponse.json({ error: 'رمز عبور باید ۱۲ تا ۲۵۶ کاراکتر باشد.' }, { status: 400 });
      data.passwordHash = await hashPassword(password);
    }
    const updated = await prisma.adminUser.update({ where: { id }, data, select: { id: true, email: true, name: true, role: true, active: true, updatedAt: true } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'AdminUser', entityId: id, summary: `Updated admin user: ${user.email}` } });
    return NextResponse.json({ item: jsonSafe(updated) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش کاربر انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'فقط سوپر ادمین می‌تواند حذف کند.' }, { status: 403 });
    }
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    if (entityId === admin.id) return NextResponse.json({ error: 'نمی‌توانید حساب خود را حذف کنید.' }, { status: 400 });
    const user = await prisma.adminUser.findUnique({ where: { id: entityId } });
    if (!user) return NextResponse.json({ error: 'کاربر پیدا نشد.' }, { status: 404 });
    await prisma.adminUser.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'AdminUser', entityId, summary: `Deleted admin user: ${user.email}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف کاربر انجام نشد.' }, { status: 500 });
  }
}
