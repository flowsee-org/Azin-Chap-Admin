import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { sanitizeRichStrings } from '@/lib/admin-route-utils';
import type { Prisma } from '@prisma/client';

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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const key = request.nextUrl.searchParams.get('key');
    const where = key ? { key } : {};
    const items = await prisma.siteContent.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت محتوای سایت انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const key = text(body.key, 100);
    const data = sanitizeRichStrings(body.data ?? {}) as Prisma.InputJsonValue;
    if (!key) return NextResponse.json({ error: 'کلید محتوا الزامی است.' }, { status: 400 });

    const item = await prisma.siteContent.upsert({
      where: { key },
      update: { data },
      create: { key, data },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'SiteContent', entityId: item.id, summary: `Updated site content: ${key}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ذخیره محتوای سایت انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { key } = await request.json();
    const entityKey = text(key, 100);
    if (!entityKey) return NextResponse.json({ error: 'کلید نامعتبر است.' }, { status: 400 });
    await prisma.siteContent.delete({ where: { key: entityKey } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'SiteContent', entityId: entityKey, summary: `Deleted site content: ${entityKey}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف محتوای سایت انجام نشد.' }, { status: 500 });
  }
}
