import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma, MachineType } from '@prisma/client';
import {
  allImageMediaExist,
  allRecordsExist,
  jsonSafe,
  optionalId,
  parseIdList,
  parseSpecs,
  parseTextPairs,
  slugify,
  text,
} from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

const MACHINE_TYPES: MachineType[] = ['OFFSET', 'DIE_CUT', 'RIGID_BOX', 'FINISHING', 'OTHER'];

const includeMachine = {
  texts: true,
  features: { orderBy: { sortOrder: 'asc' as const }, include: { texts: true } },
  images: { orderBy: { sortOrder: 'asc' as const }, include: { media: true } },
  services: { include: { service: { include: { texts: true } } } },
};

function parseMachineType(value: unknown): MachineType {
  return MACHINE_TYPES.includes(value as MachineType) ? (value as MachineType) : 'OTHER';
}

function featureData(value: unknown) {
  return parseTextPairs(value).map((row, index) => ({
    sortOrder: index,
    texts: {
      create: [
        { locale: 'fa' as const, text: row.textFa || row.textEn },
        ...(row.textEn ? [{ locale: 'en' as const, text: row.textEn }] : []),
      ],
    },
  }));
}

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();
    const items = await prisma.machine.findMany({
      orderBy: [{ sortOrder: 'asc' }],
      include: includeMachine,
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
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const serviceIds = parseIdList(body.serviceIds);
    if (!serviceIds) return NextResponse.json({ error: 'فهرست خدمات مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('service', serviceIds))) return NextResponse.json({ error: 'یکی از خدمات انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.nameEn, 180) || nameFa);
    const nameEn = text(body.nameEn, 180);
    const machine = await prisma.machine.create({
      data: {
        slug,
        model: optionalId(body.model, 200),
        manufacturer: optionalId(body.manufacturer, 200),
        origin: optionalId(body.origin, 200),
        maxFormat: optionalId(body.maxFormat, 200),
        type: parseMachineType(body.type),
        active: body.active !== false,
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        texts: {
          create: [
            { locale: 'fa', name: nameFa, speed: optionalId(body.speedFa, 200), description: text(body.descriptionFa, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryFa, 120), subtitle: optionalId(body.subtitleFa, 300), specs: parseSpecs(body.specsFa) },
            ...(nameEn ? [{ locale: 'en' as const, name: nameEn, speed: optionalId(body.speedEn, 200), description: text(body.descriptionEn, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryEn, 120), subtitle: optionalId(body.subtitleEn, 300), specs: parseSpecs(body.specsEn) }] : []),
          ],
        },
        features: { create: featureData(body.features) },
        services: serviceIds.length ? { create: serviceIds.map((serviceId, index) => ({ serviceId, sortOrder: index })) } : undefined,
        images: { create: imageIds.map((mediaId, index) => ({ mediaId, sortOrder: index })) },
      },
      include: includeMachine,
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Machine', entityId: machine.id, summary: `Created machine: ${nameFa}` } });
    return NextResponse.json({ item: jsonSafe(machine) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/machines] POST failed:', error);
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
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const serviceIds = parseIdList(body.serviceIds);
    if (!serviceIds) return NextResponse.json({ error: 'فهرست خدمات مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('service', serviceIds))) return NextResponse.json({ error: 'یکی از خدمات انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.nameEn, 180) || nameFa);
    const nameEn = text(body.nameEn, 180);
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.machine.update({
        where: { id },
        data: {
          slug,
          model: optionalId(body.model, 200),
          manufacturer: optionalId(body.manufacturer, 200),
          origin: optionalId(body.origin, 200),
          maxFormat: optionalId(body.maxFormat, 200),
          type: parseMachineType(body.type),
          active: body.active !== false,
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          texts: {
            upsert: [
              {
                where: { machineId_locale: { machineId: id, locale: 'fa' as const } },
                create: { locale: 'fa' as const, name: nameFa, speed: optionalId(body.speedFa, 200), description: text(body.descriptionFa, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryFa, 120), subtitle: optionalId(body.subtitleFa, 300), specs: parseSpecs(body.specsFa) },
                update: { name: nameFa, speed: optionalId(body.speedFa, 200), description: text(body.descriptionFa, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryFa, 120), subtitle: optionalId(body.subtitleFa, 300), specs: parseSpecs(body.specsFa) },
              },
              ...(nameEn ? [{
                where: { machineId_locale: { machineId: id, locale: 'en' as const } },
                create: { locale: 'en' as const, name: nameEn, speed: optionalId(body.speedEn, 200), description: text(body.descriptionEn, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryEn, 120), subtitle: optionalId(body.subtitleEn, 300), specs: parseSpecs(body.specsEn) },
                update: { name: nameEn, speed: optionalId(body.speedEn, 200), description: text(body.descriptionEn, 12000), code: optionalId(body.code, 100), category: optionalId(body.categoryEn, 120), subtitle: optionalId(body.subtitleEn, 300), specs: parseSpecs(body.specsEn) },
              }] : []),
            ],
          },
        },
      });
      if (!nameEn) await tx.machineText.deleteMany({ where: { machineId: id, locale: 'en' } });
      await tx.machineFeature.deleteMany({ where: { machineId: id } });
      for (const [index, row] of parseTextPairs(body.features).entries()) {
        await tx.machineFeature.create({
          data: {
            machineId: id,
            sortOrder: index,
            texts: {
              create: [
                { locale: 'fa', text: row.textFa || row.textEn },
                ...(row.textEn ? [{ locale: 'en' as const, text: row.textEn }] : []),
              ],
            },
          },
        });
      }
      await tx.serviceMachine.deleteMany({ where: { machineId: id } });
      if (serviceIds.length) {
        await tx.serviceMachine.createMany({ data: serviceIds.map((serviceId, index) => ({ serviceId, machineId: id, sortOrder: index })) });
      }
      await tx.machineImage.deleteMany({ where: { machineId: id } });
      if (imageIds.length) {
        await tx.machineImage.createMany({ data: imageIds.map((mediaId, index) => ({ machineId: id, mediaId, sortOrder: index })) });
      }
      return tx.machine.findUnique({ where: { id }, include: includeMachine });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Machine', entityId: id, summary: `Updated machine: ${nameFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/machines] PATCH failed:', error);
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
