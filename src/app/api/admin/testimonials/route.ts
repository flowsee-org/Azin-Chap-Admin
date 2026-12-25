import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';

const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);
const optionalId = (value: unknown) => text(value, 100) || null;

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
    const items = await prisma.testimonial.findMany({
      orderBy: [{ sortOrder: 'asc' }],
      include: { texts: true, client: true },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت نظرات مشتریان انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const authorName = text(body.authorName, 180);
    if (!authorName) return NextResponse.json({ error: 'نام نویسنده الزامی است.' }, { status: 400 });
    const testimonial = await prisma.testimonial.create({
      data: {
        authorName,
        authorTitleFa: optionalId(body.authorTitleFa),
        authorTitleEn: optionalId(body.authorTitleEn),
        rating: body.rating ? Math.max(1, Math.min(5, Number(body.rating))) : null,
        featured: Boolean(body.featured),
        published: Boolean(body.published),
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        clientId: optionalId(body.clientId),
        texts: {
          create: [
            { locale: 'fa' as const, quote: text(body.quoteFa, 5000) },
            ...(text(body.quoteEn, 5000) ? [{ locale: 'en' as const, quote: text(body.quoteEn, 5000) }] : []),
          ],
        },
      },
      include: { texts: true, client: true },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Testimonial', entityId: testimonial.id, summary: `Created testimonial: ${authorName}` } });
    return NextResponse.json({ item: jsonSafe(testimonial) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ذخیره نظر مشتری انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه نظر مشتری الزامی است.' }, { status: 400 });
    const authorName = text(body.authorName, 180);
    if (!authorName) return NextResponse.json({ error: 'نام نویسنده الزامی است.' }, { status: 400 });
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.testimonial.update({
        where: { id },
        data: {
          authorName,
          authorTitleFa: optionalId(body.authorTitleFa),
          authorTitleEn: optionalId(body.authorTitleEn),
          rating: body.rating ? Math.max(1, Math.min(5, Number(body.rating))) : null,
          featured: Boolean(body.featured),
          published: Boolean(body.published),
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          clientId: optionalId(body.clientId),
          texts: {
            upsert: [
              { where: { testimonialId_locale: { testimonialId: id, locale: 'fa' as const } }, create: { locale: 'fa' as const, quote: text(body.quoteFa, 5000) }, update: { quote: text(body.quoteFa, 5000) } },
              ...(text(body.quoteEn, 5000) ? [{ where: { testimonialId_locale: { testimonialId: id, locale: 'en' as const } }, create: { locale: 'en' as const, quote: text(body.quoteEn, 5000) }, update: { quote: text(body.quoteEn, 5000) } }] : []),
            ],
          },
        },
      });
      return tx.testimonial.findUnique({ where: { id }, include: { texts: true, client: true } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Testimonial', entityId: id, summary: `Updated testimonial: ${authorName}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش نظر مشتری انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.testimonial.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Testimonial', entityId, summary: `Deleted testimonial: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف نظر مشتری انجام نشد.' }, { status: 500 });
  }
}
