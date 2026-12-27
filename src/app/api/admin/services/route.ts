import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import {
  allImageMediaExist,
  allRecordsExist,
  jsonSafe,
  optionalId,
  parseIdList,
  parseSpecs,
  parseTextPairs,
  richText,
  slugify,
  text,
} from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

const includeService = {
  texts: true,
  capabilities: { orderBy: { sortOrder: 'asc' as const }, include: { texts: true } },
  machines: { include: { machine: { include: { texts: true } } } },
  images: { orderBy: { sortOrder: 'asc' as const }, include: { media: true } },
  cover: true,
  seo: true,
};

function capabilityInputs(value: unknown) {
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

function capabilityCreates(value: unknown) {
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

function seoFields(body: Record<string, unknown>) {
  return {
    metaTitleFa: text(body.metaTitleFa, 180) || null,
    metaTitleEn: text(body.metaTitleEn, 180) || null,
    metaDescriptionFa: text(body.metaDescriptionFa, 320) || null,
    metaDescriptionEn: text(body.metaDescriptionEn, 320) || null,
  };
}

export async function GET(_request: NextRequest) {
  try {
    await requireAdmin();
    const items = await prisma.service.findMany({
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      include: includeService,
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت خدمات انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی خدمت الزامی است.' }, { status: 400 });
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const machineIds = parseIdList(body.machineIds);
    if (!machineIds) return NextResponse.json({ error: 'فهرست دستگاه‌های مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('machine', machineIds))) return NextResponse.json({ error: 'یکی از دستگاه‌های انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const titleEn = text(body.titleEn, 180);
    const service = await prisma.service.create({
      data: {
        slug,
        code: optionalId(body.code),
        status,
        featured: Boolean(body.featured),
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        iconName: optionalId(body.iconName, 100),
        coverId: optionalId(body.coverId),
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        texts: {
          create: [
            { locale: 'fa', title: titleFa, summary: richText(body.summaryFa, 2000), description: richText(body.descriptionFa), turnaroundTime: optionalId(body.turnaroundTimeFa, 200), specs: parseSpecs(body.specsFa) },
            ...(titleEn ? [{ locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: richText(body.descriptionEn), turnaroundTime: optionalId(body.turnaroundTimeEn, 200), specs: parseSpecs(body.specsEn) }] : []),
          ],
        },
        capabilities: { create: capabilityCreates(body.capabilities) },
        machines: machineIds.length ? { create: machineIds.map((machineId, index) => ({ machineId, sortOrder: index })) } : undefined,
        images: { create: imageIds.map((mediaId, index) => ({ mediaId, sortOrder: index })) },
        seo: { create: seoFields(body) },
      },
      include: includeService,
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Service', entityId: service.id, summary: `Created service: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(service) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/services] POST failed:', error);
    return NextResponse.json({ error: 'ذخیره خدمت انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه خدمت الزامی است.' }, { status: 400 });
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی الزامی است.' }, { status: 400 });
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const machineIds = parseIdList(body.machineIds);
    if (!machineIds) return NextResponse.json({ error: 'فهرست دستگاه‌های مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('machine', machineIds))) return NextResponse.json({ error: 'یکی از دستگاه‌های انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const titleEn = text(body.titleEn, 180);
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.service.update({
        where: { id },
        data: {
          slug,
          code: optionalId(body.code),
          status,
          featured: Boolean(body.featured),
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          iconName: optionalId(body.iconName, 100),
          coverId: optionalId(body.coverId),
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          texts: {
            upsert: [
              {
                where: { serviceId_locale: { serviceId: id, locale: 'fa' as const } },
                create: { locale: 'fa' as const, title: titleFa, summary: richText(body.summaryFa, 2000), description: richText(body.descriptionFa), turnaroundTime: optionalId(body.turnaroundTimeFa, 200), specs: parseSpecs(body.specsFa) },
                update: { title: titleFa, summary: richText(body.summaryFa, 2000), description: richText(body.descriptionFa), turnaroundTime: optionalId(body.turnaroundTimeFa, 200), specs: parseSpecs(body.specsFa) },
              },
              ...(titleEn ? [{
                where: { serviceId_locale: { serviceId: id, locale: 'en' as const } },
                create: { locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: richText(body.descriptionEn), turnaroundTime: optionalId(body.turnaroundTimeEn, 200), specs: parseSpecs(body.specsEn) },
                update: { title: titleEn, summary: richText(body.summaryEn, 2000), description: richText(body.descriptionEn), turnaroundTime: optionalId(body.turnaroundTimeEn, 200), specs: parseSpecs(body.specsEn) },
              }] : []),
            ],
          },
          seo: { upsert: { create: seoFields(body), update: seoFields(body) } },
        },
      });
      if (!titleEn) await tx.serviceText.deleteMany({ where: { serviceId: id, locale: 'en' } });
      await tx.serviceCapability.deleteMany({ where: { serviceId: id } });
      const capabilities = capabilityInputs(body.capabilities);
      for (const capability of capabilities) {
        await tx.serviceCapability.create({
          data: {
            serviceId: id,
            sortOrder: capability.sortOrder,
            texts: capability.texts,
          },
        });
      }
      await tx.serviceMachine.deleteMany({ where: { serviceId: id } });
      if (machineIds.length) {
        await tx.serviceMachine.createMany({ data: machineIds.map((machineId, index) => ({ serviceId: id, machineId, sortOrder: index })) });
      }
      await tx.serviceImage.deleteMany({ where: { serviceId: id } });
      if (imageIds.length) {
        await tx.serviceImage.createMany({ data: imageIds.map((mediaId, index) => ({ serviceId: id, mediaId, sortOrder: index })) });
      }
      return tx.service.findUnique({ where: { id }, include: includeService });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Service', entityId: id, summary: `Updated service: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/services] PATCH failed:', error);
    return NextResponse.json({ error: 'ویرایش خدمت انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.service.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'Service', entityId, summary: `Deleted service: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف خدمت انجام نشد.' }, { status: 500 });
  }
}
