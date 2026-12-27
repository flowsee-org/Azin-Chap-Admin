import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { sanitizeArticleHtml } from '@/lib/article-html';
import {
  allImageMediaExist,
  allRecordsExist,
  jsonSafe,
  optionalId,
  parseIdList,
  parseTextPairs,
  richText,
  slugify,
  text,
} from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

const includeProject = {
  texts: true,
  clients: { include: { client: { include: { logo: true } } } },
  deliverables: { orderBy: { sortOrder: 'asc' as const }, include: { texts: true } },
  images: { orderBy: { sortOrder: 'asc' as const }, include: { media: true } },
  cover: true,
  product: { select: { id: true, slug: true, texts: true } },
  seo: true,
};

function seoFields(body: Record<string, unknown>) {
  return {
    metaTitleFa: text(body.metaTitleFa, 180) || null,
    metaTitleEn: text(body.metaTitleEn, 180) || null,
    metaDescriptionFa: text(body.metaDescriptionFa, 320) || null,
    metaDescriptionEn: text(body.metaDescriptionEn, 320) || null,
  };
}

async function resolveProductId(value: unknown): Promise<string | null | undefined> {
  const productId = optionalId(value);
  if (!productId) return null;
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  return product ? product.id : undefined;
}

function deliverableCreates(value: unknown) {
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
    const items = await prisma.portfolioProject.findMany({
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
      include: includeProject,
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
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const clientIds = parseIdList(body.clientIds);
    if (!clientIds) return NextResponse.json({ error: 'فهرست مشتریان مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('client', clientIds))) return NextResponse.json({ error: 'یکی از مشتریان انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const productId = await resolveProductId(body.productId);
    if (productId === undefined) return NextResponse.json({ error: 'محصول مرتبط انتخاب‌شده وجود ندارد.' }, { status: 400 });
    const titleEn = text(body.titleEn, 180);
    const project = await prisma.portfolioProject.create({
      data: {
        slug,
        status,
        featured: Boolean(body.featured),
        sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        coverId: optionalId(body.coverId),
        productId,
        completionDate: body.completionDate ? new Date(body.completionDate) : null,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        texts: {
          create: [
            { locale: 'fa', title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)), industry: optionalId(body.industryFa, 200), material: optionalId(body.materialFa, 300), clientName: optionalId(body.clientFa, 200) },
            ...(titleEn ? [{ locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)), industry: optionalId(body.industryEn, 200), material: optionalId(body.materialEn, 300), clientName: optionalId(body.clientEn, 200) }] : []),
          ],
        },
        clients: clientIds.length ? { create: clientIds.map((clientId) => ({ clientId })) } : undefined,
        deliverables: { create: deliverableCreates(body.deliverables) },
        images: { create: imageIds.map((mediaId, index) => ({ mediaId, sortOrder: index })) },
        seo: { create: seoFields(body) },
      },
      include: includeProject,
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'PortfolioProject', entityId: project.id, summary: `Created project: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(project) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/portfolio] POST failed:', error);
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
    const imageIds = parseIdList(body.imageIds);
    if (!imageIds) return NextResponse.json({ error: 'فهرست تصاویر نامعتبر است.' }, { status: 400 });
    if (!(await allImageMediaExist(imageIds))) return NextResponse.json({ error: 'یکی از تصاویر موجود نیست.' }, { status: 400 });
    const clientIds = parseIdList(body.clientIds);
    if (!clientIds) return NextResponse.json({ error: 'فهرست مشتریان مرتبط نامعتبر است.' }, { status: 400 });
    if (!(await allRecordsExist('client', clientIds))) return NextResponse.json({ error: 'یکی از مشتریان انتخاب‌شده وجود ندارد.' }, { status: 400 });

    const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const productId = await resolveProductId(body.productId);
    if (productId === undefined) return NextResponse.json({ error: 'محصول مرتبط انتخاب‌شده وجود ندارد.' }, { status: 400 });
    const titleEn = text(body.titleEn, 180);
    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.portfolioProject.update({
        where: { id },
        data: {
          slug,
          status,
          featured: Boolean(body.featured),
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          coverId: optionalId(body.coverId),
          productId,
          completionDate: body.completionDate ? new Date(body.completionDate) : null,
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          texts: {
            upsert: [
              {
                where: { projectId_locale: { projectId: id, locale: 'fa' as const } },
                create: { locale: 'fa' as const, title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)), industry: optionalId(body.industryFa, 200), material: optionalId(body.materialFa, 300), clientName: optionalId(body.clientFa, 200) },
                update: { title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)), industry: optionalId(body.industryFa, 200), material: optionalId(body.materialFa, 300), clientName: optionalId(body.clientFa, 200) },
              },
              ...(titleEn ? [{
                where: { projectId_locale: { projectId: id, locale: 'en' as const } },
                create: { locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)), industry: optionalId(body.industryEn, 200), material: optionalId(body.materialEn, 300), clientName: optionalId(body.clientEn, 200) },
                update: { title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)), industry: optionalId(body.industryEn, 200), material: optionalId(body.materialEn, 300), clientName: optionalId(body.clientEn, 200) },
              }] : []),
            ],
          },
          seo: { upsert: { create: seoFields(body), update: seoFields(body) } },
        },
      });
      if (!titleEn) await tx.projectText.deleteMany({ where: { projectId: id, locale: 'en' } });
      await tx.projectClient.deleteMany({ where: { projectId: id } });
      if (clientIds.length) {
        await tx.projectClient.createMany({ data: clientIds.map((clientId) => ({ projectId: id, clientId })) });
      }
      await tx.projectDeliverable.deleteMany({ where: { projectId: id } });
      for (const [index, row] of parseTextPairs(body.deliverables).entries()) {
        await tx.projectDeliverable.create({
          data: {
            projectId: id,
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
      await tx.projectImage.deleteMany({ where: { projectId: id } });
      if (imageIds.length) {
        await tx.projectImage.createMany({ data: imageIds.map((mediaId, index) => ({ projectId: id, mediaId, sortOrder: index })) });
      }
      return tx.portfolioProject.findUnique({ where: { id }, include: includeProject });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'PortfolioProject', entityId: id, summary: `Updated project: ${titleFa}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/portfolio] PATCH failed:', error);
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
