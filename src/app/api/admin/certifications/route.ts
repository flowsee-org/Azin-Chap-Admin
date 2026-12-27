import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { richText } from '@/lib/admin-route-utils';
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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const items = await prisma.certification.findMany({
      orderBy: [{ sortOrder: 'asc' }],
      include: { texts: true, document: true },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت گواهینامه‌ها انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی گواهینامه الزامی است.' }, { status: 400 });
    const certification = await prisma.certification.create({
      data: {
        code: optionalId(body.code),
        issuerReference: optionalId(body.issuerReference),
        issuedAt: body.issuedAt ? new Date(body.issuedAt) : null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        active: body.active !== false,
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        documentId: optionalId(body.documentId),
        texts: {
          create: [
            { locale: 'fa' as const, title: titleFa, issuer: optionalId(body.issuerFa), description: richText(body.descriptionFa), status: optionalId(body.statusFa), scope: optionalId(body.scopeFa) },
            ...(text(body.titleEn, 180) ? [{ locale: 'en' as const, title: text(body.titleEn, 180), issuer: optionalId(body.issuerEn), description: richText(body.descriptionEn), status: optionalId(body.statusEn), scope: optionalId(body.scopeEn) }] : []),
          ],
        },
      },
      include: { texts: true, document: true },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Certification', entityId: certification.id, summary: `Created certification: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(certification) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ذخیره گواهینامه انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه گواهینامه الزامی است.' }, { status: 400 });
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی الزامی است.' }, { status: 400 });
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.certification.update({
        where: { id },
        data: {
          code: optionalId(body.code), issuerReference: optionalId(body.issuerReference),
          issuedAt: body.issuedAt ? new Date(body.issuedAt) : null,
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
          active: body.active !== false,
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          documentId: optionalId(body.documentId),
          texts: {
            upsert: [
              { where: { certificationId_locale: { certificationId: id, locale: 'fa' as const } }, create: { locale: 'fa' as const, title: titleFa, issuer: optionalId(body.issuerFa), description: richText(body.descriptionFa), status: optionalId(body.statusFa), scope: optionalId(body.scopeFa) }, update: { title: titleFa, issuer: optionalId(body.issuerFa), description: richText(body.descriptionFa), ...(body.statusFa !== undefined ? { status: optionalId(body.statusFa) } : {}), ...(body.scopeFa !== undefined ? { scope: optionalId(body.scopeFa) } : {}) } },
              ...(text(body.titleEn, 180) ? [{ where: { certificationId_locale: { certificationId: id, locale: 'en' as const } }, create: { locale: 'en' as const, title: text(body.titleEn, 180), issuer: optionalId(body.issuerEn), description: richText(body.descriptionEn), status: optionalId(body.statusEn), scope: optionalId(body.scopeEn) }, update: { title: text(body.titleEn, 180), issuer: optionalId(body.issuerEn), description: richText(body.descriptionEn), ...(body.statusEn !== undefined ? { status: optionalId(body.statusEn) } : {}), ...(body.scopeEn !== undefined ? { scope: optionalId(body.scopeEn) } : {}) } }] : []),
            ],
          },
        },
      });
      return tx.certification.findUnique({ where: { id }, include: { texts: true, document: true } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Certification', entityId: id, summary: `Updated certification: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش گواهینامه انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.certification.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Certification', entityId, summary: `Deleted certification: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف گواهینامه انجام نشد.' }, { status: 500 });
  }
}
