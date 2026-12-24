import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';

const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);
const optionalId = (value: unknown) => text(value, 100) || null;

function parseImageIds(value: unknown): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 100) return null;
  if (value.some((id) => typeof id !== 'string' || !id.trim())) return null;
  return Array.from(new Set((value as string[]).map((id) => id.trim())));
}

async function allImageMediaExist(ids: string[]) {
  if (!ids.length) return true;
  const count = await prisma.media.count({ where: { id: { in: ids }, type: 'IMAGE' } });
  return count === ids.length;
}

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

function slugify(value: string) {
  return value
    .normalize('NFKD')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || `item-${Date.now()}`;
}

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();
    const items = await prisma.machine.findMany({
      orderBy: [{ sortOrder: 'asc' }],
      include: {
        texts: true,
        features: { orderBy: { sortOrder: 'asc' }, include: { texts: true } },
        images: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
        services: { include: { service: true } },
      },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت دستگاه‌ها انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const nameFa = text(body.nameFa, 180);
    if (!nameFa) return NextResponse.json({ error: 'نام فارسی دستگاه الزامی است.' }, { status: 400 });
    const imageIds = parseImageIds(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const slug = slugify(text(body.slug, 120) || text(body.nameEn, 180) || nameFa);
    const machine = await prisma.machine.create({
      data: {
        slug,
        model: optionalId(body.model),
        manufacturer: optionalId(body.manufacturer),
        origin: optionalId(body.origin),
        maxFormat: optionalId(body.maxFormat),
        type: body.type || 'OTHER',
        active: body.active !== false,
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        texts: {
          create: [
            { locale: 'fa', name: nameFa, speed: optionalId(body.speedFa), description: text(body.descriptionFa, 12000) },
            ...(text(body.nameEn, 180) ? [{ locale: 'en' as const, name: text(body.nameEn, 180), speed: optionalId(body.speedEn), description: text(body.descriptionEn, 12000) }] : []),
          ],
        },
        images: { create: imageIds.map((mediaId, index) => ({ mediaId, sortOrder: index })) },
      },
      include: { texts: true, features: { include: { texts: true } }, images: { include: { media: true } }, services: { include: { service: true } } },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Machine', entityId: machine.id, summary: `Created machine: ${nameFa}` } });
    return NextResponse.json({ item: jsonSafe(machine) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ذخیره دستگاه انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه دستگاه الزامی است.' }, { status: 400 });
    const nameFa = text(body.nameFa, 180);
    if (!nameFa) return NextResponse.json({ error: 'نام فارسی الزامی است.' }, { status: 400 });
    const imageIds = parseImageIds(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const slug = slugify(text(body.slug, 120) || text(body.nameEn, 180) || nameFa);
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.machine.update({
        where: { id },
        data: {
          slug, model: optionalId(body.model), manufacturer: optionalId(body.manufacturer), origin: optionalId(body.origin),
          maxFormat: optionalId(body.maxFormat), type: body.type || 'OTHER', active: body.active !== false,
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          texts: {
            upsert: [
              { where: { machineId_locale: { machineId: id, locale: 'fa' as const } }, create: { locale: 'fa' as const, name: nameFa, speed: optionalId(body.speedFa), description: text(body.descriptionFa, 12000) }, update: { name: nameFa, speed: optionalId(body.speedFa), description: text(body.descriptionFa, 12000) } },
              ...(text(body.nameEn, 180) ? [{ where: { machineId_locale: { machineId: id, locale: 'en' as const } }, create: { locale: 'en' as const, name: text(body.nameEn, 180), speed: optionalId(body.speedEn), description: text(body.descriptionEn, 12000) }, update: { name: text(body.nameEn, 180), speed: optionalId(body.speedEn), description: text(body.descriptionEn, 12000) } }] : []),
            ],
          },
        },
      });
      await tx.machineImage.deleteMany({ where: { machineId: id } });
      if (imageIds.length) {
        await tx.machineImage.createMany({ data: imageIds.map((mediaId, index) => ({ machineId: id, mediaId, sortOrder: index })) });
      }
      return tx.machine.findUnique({ where: { id }, include: { texts: true, features: { include: { texts: true } }, images: { include: { media: true } }, services: { include: { service: true } } } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Machine', entityId: id, summary: `Updated machine: ${nameFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش دستگاه انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.machine.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Machine', entityId, summary: `Deleted machine: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف دستگاه انجام نشد.' }, { status: 500 });
  }
}
