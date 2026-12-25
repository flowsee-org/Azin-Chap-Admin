import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { jsonSafe, text } from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const type = request.nextUrl.searchParams.get('type');
    const query = text(request.nextUrl.searchParams.get('q'), 100);
    const where: Record<string, unknown> = {};
    if (type && ['IMAGE', 'DOCUMENT', 'VIDEO', 'OTHER'].includes(type)) {
      where.type = type;
    }
    if (query) {
      where.OR = [
        { originalName: { contains: query, mode: 'insensitive' } },
        { altFa: { contains: query, mode: 'insensitive' } },
        { altEn: { contains: query, mode: 'insensitive' } },
        { storageKey: { contains: query, mode: 'insensitive' } },
      ];
    }
    const items = await prisma.media.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 300,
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

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه پرونده نامعتبر است.' }, { status: 400 });
    const existing = await prisma.media.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'پرونده پیدا نشد.' }, { status: 404 });
    const item = await prisma.media.update({
      where: { id },
      data: {
        originalName: body.originalName !== undefined ? text(body.originalName, 300) || existing.originalName : undefined,
        altFa: body.altFa !== undefined ? text(body.altFa, 300) || null : undefined,
        altEn: body.altEn !== undefined ? text(body.altEn, 300) || null : undefined,
        captionFa: body.captionFa !== undefined ? text(body.captionFa, 500) || null : undefined,
        captionEn: body.captionEn !== undefined ? text(body.captionEn, 500) || null : undefined,
      },
      include: { uploadedBy: { select: { id: true, name: true, email: true } } },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Media', entityId: id, summary: `Updated media metadata: ${item.originalName || id}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'ویرایش اطلاعات پرونده انجام نشد.' }, { status: 500 });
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
    try {
      await prisma.media.delete({ where: { id: entityId } });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2003') {
        return NextResponse.json({ error: 'این پرونده در محتوای سایت استفاده شده است و حذف نمی‌شود؛ ابتدا آن را از محتوا بردارید.' }, { status: 409 });
      }
      throw error;
    }
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Media', entityId, summary: `Deleted media: ${media.originalName || entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف پرونده انجام نشد.' }, { status: 500 });
  }
}
