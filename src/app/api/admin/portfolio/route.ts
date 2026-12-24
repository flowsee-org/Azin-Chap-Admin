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
    const items = await prisma.portfolioProject.findMany({
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      include: {
        texts: true,
        clients: { include: { client: true } },
        deliverables: { orderBy: { sortOrder: 'asc' }, include: { texts: true } },
        images: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
        cover: true,
        seo: true,
      },
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت نمونه‌کارها انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی نمونه‌کار الزامی است.' }, { status: 400 });
    const imageIds = parseImageIds(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const project = await prisma.portfolioProject.create({
      data: {
        slug,
        status,
        featured: Boolean(body.featured),
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        coverId: optionalId(body.coverId),
        completionDate: body.completionDate ? new Date(body.completionDate) : null,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        texts: {
          create: [
            { locale: 'fa', title: titleFa, summary: text(body.summaryFa, 500), description: text(body.descriptionFa, 12000), industry: optionalId(body.industryFa) },
            ...(text(body.titleEn, 180) ? [{ locale: 'en' as const, title: text(body.titleEn, 180), summary: text(body.summaryEn, 500), description: text(body.descriptionEn, 12000), industry: optionalId(body.industryEn) }] : []),
          ],
        },
        images: { create: imageIds.map((mediaId, index) => ({ mediaId, sortOrder: index })) },
        seo: body.metaTitleFa || body.metaTitleEn || body.metaDescriptionFa || body.metaDescriptionEn
          ? { create: { metaTitleFa: text(body.metaTitleFa, 180), metaTitleEn: text(body.metaTitleEn, 180), metaDescriptionFa: text(body.metaDescriptionFa, 320), metaDescriptionEn: text(body.metaDescriptionEn, 320) } }
          : undefined,
      },
      include: { texts: true, clients: { include: { client: true } }, deliverables: { include: { texts: true } }, images: { include: { media: true } }, cover: true, seo: true },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'PortfolioProject', entityId: project.id, summary: `Created project: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(project) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ذخیره نمونه‌کار انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id) return NextResponse.json({ error: 'شناسه نمونه‌کار الزامی است.' }, { status: 400 });
    const titleFa = text(body.titleFa, 180);
    if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی الزامی است.' }, { status: 400 });
    const imageIds = parseImageIds(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.portfolioProject.update({
        where: { id },
        data: {
          slug, status, featured: Boolean(body.featured), sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          coverId: optionalId(body.coverId),
          completionDate: body.completionDate ? new Date(body.completionDate) : null,
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          texts: {
            upsert: [
              { where: { projectId_locale: { projectId: id, locale: 'fa' as const } }, create: { locale: 'fa' as const, title: titleFa, summary: text(body.summaryFa, 500), description: text(body.descriptionFa, 12000), industry: optionalId(body.industryFa) }, update: { title: titleFa, summary: text(body.summaryFa, 500), description: text(body.descriptionFa, 12000), industry: optionalId(body.industryFa) } },
              ...(text(body.titleEn, 180) ? [{ where: { projectId_locale: { projectId: id, locale: 'en' as const } }, create: { locale: 'en' as const, title: text(body.titleEn, 180), summary: text(body.summaryEn, 500), description: text(body.descriptionEn, 12000), industry: optionalId(body.industryEn) }, update: { title: text(body.titleEn, 180), summary: text(body.summaryEn, 500), description: text(body.descriptionEn, 12000), industry: optionalId(body.industryEn) } }] : []),
            ],
          },
        },
      });
      await tx.projectImage.deleteMany({ where: { projectId: id } });
      if (imageIds.length) {
        await tx.projectImage.createMany({ data: imageIds.map((mediaId, index) => ({ projectId: id, mediaId, sortOrder: index })) });
      }
      return tx.portfolioProject.findUnique({ where: { id }, include: { texts: true, clients: { include: { client: true } }, deliverables: { include: { texts: true } }, images: { include: { media: true } }, cover: true, seo: true } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'PortfolioProject', entityId: id, summary: `Updated project: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش نمونه‌کار انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    await prisma.portfolioProject.delete({ where: { id: entityId } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'PortfolioProject', entityId, summary: `Deleted project: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف نمونه‌کار انجام نشد.' }, { status: 500 });
  }
}
