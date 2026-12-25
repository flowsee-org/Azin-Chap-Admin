import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { jsonSafe, slugify, text } from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

export async function GET() {
  try {
    await requireAdmin();
    const items = await prisma.finishingOption.findMany({
      orderBy: { slug: 'asc' },
      include: { texts: true, _count: { select: { products: true } } },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت گزینه‌های تکمیل انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const nameFa = text(body.nameFa, 180);
    const nameEn = text(body.nameEn, 180);
    if (!nameFa && !nameEn) return NextResponse.json({ error: 'نام گزینه تکمیل را وارد کنید.' }, { status: 400 });
    const faName = nameFa || nameEn;
    const enName = nameEn || nameFa;
    const item = await prisma.finishingOption.create({
      data: {
        slug: slugify(text(body.slug, 120) || enName || faName),
        texts: {
          create: [
            { locale: 'fa', name: faName, description: text(body.descriptionFa, 1000) || null },
            { locale: 'en', name: enName, description: text(body.descriptionEn, 1000) || null },
          ],
        },
      },
      include: { texts: true, _count: { select: { products: true } } },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'FinishingOption', entityId: item.id, summary: `Created finishing option: ${faName}` } });
    return NextResponse.json({ item: jsonSafe(item) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک قبلاً ثبت شده است.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'ذخیره گزینه تکمیل انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه گزینه الزامی است.' }, { status: 400 });
    const nameFa = text(body.nameFa, 180);
    const nameEn = text(body.nameEn, 180);
    if (!nameFa && !nameEn) return NextResponse.json({ error: 'نام گزینه تکمیل را وارد کنید.' }, { status: 400 });
    const faName = nameFa || nameEn;
    const enName = nameEn || nameFa;
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.finishingOption.update({
        where: { id },
        data: { slug: slugify(text(body.slug, 120) || enName || faName) },
      });
      await Promise.all([
        tx.finishingOptionText.upsert({
          where: { optionId_locale: { optionId: id, locale: 'fa' } },
          create: { optionId: id, locale: 'fa', name: faName, description: text(body.descriptionFa, 1000) || null },
          update: { name: faName, description: text(body.descriptionFa, 1000) || null },
        }),
        tx.finishingOptionText.upsert({
          where: { optionId_locale: { optionId: id, locale: 'en' } },
          create: { optionId: id, locale: 'en', name: enName, description: text(body.descriptionEn, 1000) || null },
          update: { name: enName, description: text(body.descriptionEn, 1000) || null },
        }),
      ]);
      return tx.finishingOption.findUnique({ where: { id }, include: { texts: true, _count: { select: { products: true } } } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'FinishingOption', entityId: id, summary: `Updated finishing option: ${faName}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک قبلاً ثبت شده است.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'ویرایش گزینه تکمیل انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.finishingOption.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'FinishingOption', entityId, summary: `Deleted finishing option: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف گزینه تکمیل انجام نشد.' }, { status: 500 });
  }
}
