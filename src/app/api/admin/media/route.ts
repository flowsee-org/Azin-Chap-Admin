import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const type = request.nextUrl.searchParams.get('type');
    const where: Record<string, unknown> = {};
    if (type && ['IMAGE', 'DOCUMENT', 'VIDEO', 'OTHER'].includes(type)) {
      where.type = type;
    }
    const items = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { uploadedBy: { select: { id: true, name: true, email: true } } },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت پرونده‌های رسانه‌ای انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    const media = await prisma.media.findUnique({ where: { id: entityId } });
    if (!media) return NextResponse.json({ error: 'پرونده پیدا نشد.' }, { status: 404 });
    await prisma.media.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Media', entityId, summary: `Deleted media: ${media.originalName || entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف پرونده انجام نشد.' }, { status: 500 });
  }
}
