import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { sanitizeArticleHtml } from '@/lib/article-html';
import {
  allRecordsExist,
  jsonSafe,
  optionalId,
  parseIdList,
  parseOptionalInt,
  parsePairedSpecs,
  parseTextPairs,
  richText,
  slugify,
  text,
} from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

const includeProduct = {
  category: { include: { texts: true } },
  texts: true,
  cover: true,
  images: { orderBy: { sortOrder: 'asc' as const }, include: { media: true } },
  specs: { orderBy: { sortOrder: 'asc' as const }, include: { texts: true } },
  features: { orderBy: { sortOrder: 'asc' as const }, include: { texts: true } },
  finishing: { orderBy: { sortOrder: 'asc' as const }, include: { option: { include: { texts: true } } } },
  seo: true,
};

const includeArticle = {
  texts: true,
  category: { include: { texts: true } },
  cover: true,
  tags: true,
  seo: true,
};

const parsePriority = (value: unknown) => {
  const parsed = Math.trunc(Number(value));
  return Number.isFinite(parsed) ? Math.max(-9999, Math.min(9999, parsed)) : 0;
};

async function allImageMediaExist(ids: string[]) {
  if (!ids.length) return true;
  const count = await prisma.media.count({ where: { id: { in: ids }, type: 'IMAGE' } });
  return count === ids.length;
}

type ImageInput = { mediaId: string; altFa: string; altEn: string };

function parseImagePayload(body: Record<string, unknown>): ImageInput[] | null {
  if (Array.isArray(body.images)) {
    const rows = body.images
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        mediaId: text(item.mediaId, 100),
        altFa: text(item.altFa, 300),
        altEn: text(item.altEn, 300),
      }))
      .filter((item) => item.mediaId);
    if (rows.length > 100) return null;
    const seen = new Set<string>();
    return rows.filter((row) => {
      if (seen.has(row.mediaId)) return false;
      seen.add(row.mediaId);
      return true;
    });
  }
  const ids = parseIdList(body.imageIds ?? []);
  if (!ids) return null;
  return ids.map((mediaId) => ({ mediaId, altFa: '', altEn: '' }));
}

async function ensureProductCategory(nameFa: string, nameEn: string) {
  const labelFa = nameFa || nameEn;
  if (!labelFa) throw new Error('CATEGORY_REQUIRED');
  const slug = slugify(nameEn || nameFa);
  const category = await prisma.productCategory.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      texts: {
        create: [
          { locale: 'fa', name: labelFa },
          { locale: 'en', name: nameEn || labelFa },
        ],
      },
    },
  });
  await Promise.all([
    prisma.productCategoryText.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale: 'fa' } },
      create: { categoryId: category.id, locale: 'fa', name: labelFa },
      update: { name: labelFa },
    }),
    prisma.productCategoryText.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale: 'en' } },
      create: { categoryId: category.id, locale: 'en', name: nameEn || labelFa },
      update: { name: nameEn || labelFa },
    }),
  ]);
  return category;
}

async function ensureArticleCategory(nameFa: string, nameEn: string) {
  const labelFa = nameFa || nameEn;
  if (!labelFa) return null;
  const slug = slugify(nameEn || nameFa);
  const category = await prisma.articleCategory.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      texts: {
        create: [
          { locale: 'fa', name: labelFa },
          { locale: 'en', name: nameEn || labelFa },
        ],
      },
    },
  });
  await Promise.all([
    prisma.articleCategoryText.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale: 'fa' } },
      create: { categoryId: category.id, locale: 'fa', name: labelFa },
      update: { name: labelFa },
    }),
    prisma.articleCategoryText.upsert({
      where: { categoryId_locale: { categoryId: category.id, locale: 'en' } },
      create: { categoryId: category.id, locale: 'en', name: nameEn || labelFa },
      update: { name: nameEn || labelFa },
    }),
  ]);
  return category;
}

async function resolveProductCategory(body: Record<string, unknown>) {
  const categoryId = text(body.categoryId, 100);
  if (categoryId) {
    const category = await prisma.productCategory.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!category) throw new Error('CATEGORY_NOT_FOUND');
    return category;
  }
  return ensureProductCategory(text(body.categoryFa, 100), text(body.categoryEn, 100));
}

async function resolveArticleCategory(body: Record<string, unknown>) {
  const categoryId = text(body.categoryId, 100);
  if (categoryId) {
    const category = await prisma.articleCategory.findUnique({ where: { id: categoryId }, select: { id: true } });
    if (!category) throw new Error('CATEGORY_NOT_FOUND');
    return category;
  }
  return ensureArticleCategory(text(body.categoryFa, 100), text(body.categoryEn, 100));
}

function seoFields(body: Record<string, unknown>) {
  return {
    metaTitleFa: text(body.metaTitleFa, 180) || null,
    metaTitleEn: text(body.metaTitleEn, 180) || null,
    metaDescriptionFa: text(body.metaDescriptionFa, 320) || null,
    metaDescriptionEn: text(body.metaDescriptionEn, 320) || null,
  };
}

function productSpecCreates(body: Record<string, unknown>) {
  return parsePairedSpecs(body.specs, body.specsFa, body.specsEn).map((row, index) => ({
    sortOrder: index,
    texts: {
      create: [
        ...(row.labelFa || row.valueFa ? [{ locale: 'fa' as const, label: row.labelFa, value: row.valueFa }] : []),
        ...(row.labelEn || row.valueEn ? [{ locale: 'en' as const, label: row.labelEn, value: row.valueEn }] : []),
      ],
    },
  }));
}

function productFeatureCreates(body: Record<string, unknown>) {
  return parseTextPairs(body.features).map((row, index) => ({
    sortOrder: index,
    texts: {
      create: [
        ...(row.textFa || row.textEn ? [{ locale: 'fa' as const, text: row.textFa || row.textEn }] : []),
        ...(row.textEn ? [{ locale: 'en' as const, text: row.textEn }] : []),
      ],
    },
  }));
}

async function resolveFinishingIds(body: Record<string, unknown>) {
  const ids = parseIdList(body.finishingOptionIds ?? []);
  if (!ids) throw new Error('INVALID_FINISHING');
  if (ids.length && !(await allRecordsExist('finishingOption', ids))) throw new Error('INVALID_FINISHING');
  return ids;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const type = request.nextUrl.searchParams.get('type');
    if (type === 'products') {
      const [items, categories, finishingOptions] = await Promise.all([
        prisma.product.findMany({
          orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
          include: includeProduct,
        }),
        prisma.productCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }], include: { texts: true } }),
        prisma.finishingOption.findMany({ orderBy: { slug: 'asc' }, include: { texts: true } }),
      ]);
      return NextResponse.json(jsonSafe({ items, categories, finishingOptions }));
    }
    if (type === 'articles') {
      const [items, categories] = await Promise.all([
        prisma.article.findMany({
          orderBy: [{ featured: 'desc' }, { priority: 'desc' }, { publishedAt: 'desc' }, { updatedAt: 'desc' }],
          include: includeArticle,
        }),
        prisma.articleCategory.findMany({ orderBy: { sortOrder: 'asc' }, include: { texts: true } }),
      ]);
      return NextResponse.json(jsonSafe({ items, categories }));
    }
    if (type === 'clients') {
      const items = await prisma.client.findMany({
        orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }],
        include: { logo: true },
      });
      return NextResponse.json(jsonSafe({ items }));
    }
    return NextResponse.json({ error: 'نوع محتوا نامعتبر است.' }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'دریافت اطلاعات انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const type = text(body.type, 20);

    if (type === 'product') {
      const titleFa = text(body.titleFa, 180);
      if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی محصول الزامی است.' }, { status: 400 });
      const images = parseImagePayload(body);
      if (!images) return NextResponse.json({ error: 'فهرست تصاویر گالری نامعتبر است یا بیش از ۱۰۰ تصویر دارد.' }, { status: 400 });
      if (!(await allImageMediaExist(images.map((image) => image.mediaId)))) {
        return NextResponse.json({ error: 'یکی از تصاویر گالری در فضای رسانه‌ای وجود ندارد.' }, { status: 400 });
      }
      const category = await resolveProductCategory(body);
      const finishingIds = await resolveFinishingIds(body);
      const slug = slugify(text(body.slug, 120) || text(body.titleEn, 180) || titleFa);
      const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const titleEn = text(body.titleEn, 180);
      const specs = productSpecCreates(body);
      const features = productFeatureCreates(body);
      const product = await prisma.product.create({
        data: {
          slug,
          categoryId: category.id,
          status,
          specCode: optionalId(body.specCode),
          minimumOrderQty: parseOptionalInt(body.minimumOrderQty),
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
          featured: Boolean(body.featured),
          coverId: optionalId(body.coverId),
          texts: {
            create: [
              { locale: 'fa', title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)) },
              ...(titleEn ? [{ locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)) }] : []),
            ],
          },
          images: {
            create: images.map((image, index) => ({
              mediaId: image.mediaId,
              altFa: image.altFa || null,
              altEn: image.altEn || null,
              sortOrder: index,
            })),
          },
          specs: specs.length ? { create: specs } : undefined,
          features: features.length ? { create: features } : undefined,
          finishing: finishingIds.length
            ? { create: finishingIds.map((optionId, index) => ({ optionId, sortOrder: index })) }
            : undefined,
          seo: { create: seoFields(body) },
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
        },
        include: includeProduct,
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Product', entityId: product.id, summary: `Created product: ${titleFa}` } });
      return NextResponse.json({ item: jsonSafe(product) }, { status: 201 });
    }

    if (type === 'article') {
      const titleFa = text(body.titleFa, 180);
      const contentFa = sanitizeArticleHtml(text(body.contentFa, 50000));
      if (!titleFa || !contentFa) return NextResponse.json({ error: 'عنوان و متن مقاله فارسی الزامی است.' }, { status: 400 });
      const titleEn = text(body.titleEn, 180);
      const rawContentEn = text(body.contentEn, 50000);
      const excerptEn = text(body.excerptEn, 500);
      if ((titleEn || rawContentEn || excerptEn) && (!titleEn || !rawContentEn)) {
        return NextResponse.json({ error: 'برای نسخه انگلیسی مقاله، عنوان و متن انگلیسی را کامل وارد کنید.' }, { status: 400 });
      }
      const hasEnglish = Boolean(titleEn && rawContentEn);
      const category = await resolveArticleCategory(body);
      const slug = slugify(text(body.slug, 120) || titleEn || titleFa);
      const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const article = await prisma.article.create({
        data: {
          slug,
          categoryId: category?.id,
          authorId: admin.id,
          coverId: optionalId(body.coverId),
          status,
          readingMinutes: Math.max(1, Math.min(180, Number(body.readingMinutes) || 3)),
          featured: Boolean(body.featured),
          priority: parsePriority(body.priority),
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          texts: {
            create: [
              { locale: 'fa', title: titleFa, excerpt: text(body.excerptFa, 500), content: contentFa, authorName: text(body.authorName, 100) || admin.name },
              ...(hasEnglish ? [{ locale: 'en' as const, title: titleEn, excerpt: excerptEn, content: sanitizeArticleHtml(rawContentEn), authorName: text(body.authorName, 100) || admin.name }] : []),
            ],
          },
          tags: {
            create: Array.isArray(body.tags)
              ? Array.from(new Set((body.tags as unknown[]).map((tag) => text(tag, 40)).filter((tag) => tag.length > 0))).slice(0, 12).map((name) => ({ name }))
              : [],
          },
          seo: { create: seoFields(body) },
        },
        include: includeArticle,
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Article', entityId: article.id, summary: `Created article: ${titleFa}` } });
      return NextResponse.json({ item: jsonSafe(article) }, { status: 201 });
    }

    if (type === 'client') {
      const name = text(body.name, 180);
      if (!name) return NextResponse.json({ error: 'نام مشتری الزامی است.' }, { status: 400 });
      const client = await prisma.client.create({
        data: {
          name,
          websiteUrl: text(body.websiteUrl, 500) || null,
          logoId: optionalId(body.logoId),
          industryFa: text(body.industryFa, 120),
          industryEn: text(body.industryEn, 120),
          descriptionFa: richText(body.descriptionFa),
          descriptionEn: richText(body.descriptionEn),
          featured: Boolean(body.featured),
          active: body.active !== false,
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        },
        include: { logo: true },
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'Client', entityId: client.id, summary: `Created client: ${name}` } });
      return NextResponse.json({ item: jsonSafe(client) }, { status: 201 });
    }

    return NextResponse.json({ error: 'نوع محتوا نامعتبر است.' }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    if (error instanceof Error && error.message === 'CATEGORY_REQUIRED') return NextResponse.json({ error: 'دسته‌بندی محصول را وارد کنید.' }, { status: 400 });
    if (error instanceof Error && error.message === 'CATEGORY_NOT_FOUND') return NextResponse.json({ error: 'دسته‌بندی انتخاب‌شده وجود ندارد.' }, { status: 400 });
    if (error instanceof Error && error.message === 'INVALID_FINISHING') return NextResponse.json({ error: 'یکی از گزینه‌های تکمیل انتخاب‌شده نامعتبر است.' }, { status: 400 });
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک (Slug) قبلاً برای مورد دیگری ثبت شده است.' }, { status: 409 });
    }
    console.error('[admin/content] POST failed:', error);
    return NextResponse.json({ error: 'ذخیره اطلاعات انجام نشد. لطفاً مقادیر را بررسی کنید.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const id = text(body.id, 100);
    const type = text(body.type, 20);
    if (!id) return NextResponse.json({ error: 'شناسه محتوا الزامی است.' }, { status: 400 });

    if (type === 'product') {
      const titleFa = text(body.titleFa, 180);
      if (!titleFa) return NextResponse.json({ error: 'عنوان فارسی الزامی است.' }, { status: 400 });
      const images = parseImagePayload(body);
      if (!images) return NextResponse.json({ error: 'فهرست تصاویر گالری نامعتبر است یا بیش از ۱۰۰ تصویر دارد.' }, { status: 400 });
      if (!(await allImageMediaExist(images.map((image) => image.mediaId)))) {
        return NextResponse.json({ error: 'یکی از تصاویر گالری در فضای رسانه‌ای وجود ندارد.' }, { status: 400 });
      }
      const category = await resolveProductCategory(body);
      const finishingIds = await resolveFinishingIds(body);
      const titleEn = text(body.titleEn, 180);
      const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const specs = productSpecCreates(body);
      const features = productFeatureCreates(body);
      const seo = seoFields(body);
      const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        await tx.product.update({
          where: { id },
          data: {
            slug: slugify(text(body.slug, 120) || titleEn || titleFa),
            categoryId: category.id,
            status,
            featured: Boolean(body.featured),
            coverId: optionalId(body.coverId),
            minimumOrderQty: parseOptionalInt(body.minimumOrderQty),
            sortOrder: body.sortOrder !== undefined ? Math.max(0, Number(body.sortOrder) || 0) : undefined,
            ...(body.specCode !== undefined ? { specCode: optionalId(body.specCode) } : {}),
            publishedAt: status === 'PUBLISHED' ? new Date() : null,
            texts: {
              upsert: [
                {
                  where: { productId_locale: { productId: id, locale: 'fa' } },
                  create: { locale: 'fa', title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)) },
                  update: { title: titleFa, summary: richText(body.summaryFa, 2000), description: sanitizeArticleHtml(text(body.descriptionFa, 12000)) },
                },
                ...(titleEn
                  ? [{
                      where: { productId_locale: { productId: id, locale: 'en' as const } },
                      create: { locale: 'en' as const, title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)) },
                      update: { title: titleEn, summary: richText(body.summaryEn, 2000), description: sanitizeArticleHtml(text(body.descriptionEn, 12000)) },
                    }]
                  : []),
              ],
            },
            seo: { upsert: { create: seo, update: seo } },
          },
        });
        if (!titleEn) await tx.productText.deleteMany({ where: { productId: id, locale: 'en' } });
        await tx.productSpec.deleteMany({ where: { productId: id } });
        for (const spec of specs) {
          await tx.productSpec.create({ data: { ...spec, productId: id } });
        }
        await tx.productFeature.deleteMany({ where: { productId: id } });
        for (const feature of features) {
          await tx.productFeature.create({ data: { ...feature, productId: id } });
        }
        await tx.productFinishing.deleteMany({ where: { productId: id } });
        if (finishingIds.length) {
          await tx.productFinishing.createMany({
            data: finishingIds.map((optionId, index) => ({ productId: id, optionId, sortOrder: index })),
          });
        }
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (images.length) {
          await tx.productImage.createMany({
            data: images.map((image, index) => ({
              productId: id,
              mediaId: image.mediaId,
              altFa: image.altFa || null,
              altEn: image.altEn || null,
              sortOrder: index,
            })),
          });
        }
        return tx.product.findUnique({ where: { id }, include: includeProduct });
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Product', entityId: id, summary: `Updated product: ${titleFa}` } });
      return NextResponse.json({ item: jsonSafe(item) });
    }

    if (type === 'article') {
      const titleFa = text(body.titleFa, 180);
      const contentFa = sanitizeArticleHtml(text(body.contentFa, 50000));
      if (!titleFa || !contentFa) return NextResponse.json({ error: 'عنوان و متن مقاله الزامی است.' }, { status: 400 });
      const titleEn = text(body.titleEn, 180);
      const rawContentEn = text(body.contentEn, 50000);
      const excerptEn = text(body.excerptEn, 500);
      if ((titleEn || rawContentEn || excerptEn) && (!titleEn || !rawContentEn)) {
        return NextResponse.json({ error: 'برای نسخه انگلیسی مقاله، عنوان و متن انگلیسی را کامل وارد کنید.' }, { status: 400 });
      }
      const hasEnglish = Boolean(titleEn && rawContentEn);
      const category = await resolveArticleCategory(body);
      const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      const existing = await prisma.article.findUnique({ where: { id }, select: { publishedAt: true } });
      const seo = seoFields(body);
      const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        await tx.article.update({
          where: { id },
          data: {
            slug: slugify(text(body.slug, 120) || titleEn || titleFa),
            categoryId: category?.id ?? null,
            status,
            coverId: optionalId(body.coverId),
            readingMinutes: Math.max(1, Math.min(180, Number(body.readingMinutes) || 3)),
            featured: Boolean(body.featured),
            priority: parsePriority(body.priority),
            publishedAt: status === 'PUBLISHED' ? (existing?.publishedAt ?? new Date()) : null,
            texts: {
              upsert: [
                {
                  where: { articleId_locale: { articleId: id, locale: 'fa' } },
                  create: { locale: 'fa', title: titleFa, excerpt: text(body.excerptFa, 500), content: contentFa, authorName: text(body.authorName, 100) || admin.name },
                  update: { title: titleFa, excerpt: text(body.excerptFa, 500), content: contentFa, authorName: text(body.authorName, 100) || admin.name },
                },
                ...(hasEnglish
                  ? [{
                      where: { articleId_locale: { articleId: id, locale: 'en' as const } },
                      create: { locale: 'en' as const, title: titleEn, excerpt: excerptEn, content: sanitizeArticleHtml(rawContentEn), authorName: text(body.authorName, 100) || admin.name },
                      update: { title: titleEn, excerpt: excerptEn, content: sanitizeArticleHtml(rawContentEn), authorName: text(body.authorName, 100) || admin.name },
                    }]
                  : []),
              ],
            },
            tags: {
              deleteMany: {},
              create: Array.isArray(body.tags)
                ? Array.from(new Set((body.tags as unknown[]).map((tag) => text(tag, 40)).filter((tag) => tag.length > 0))).slice(0, 12).map((name) => ({ name }))
                : [],
            },
            seo: { upsert: { create: seo, update: seo } },
          },
        });
        if (!hasEnglish) await tx.articleText.deleteMany({ where: { articleId: id, locale: 'en' } });
        return tx.article.findUnique({ where: { id }, include: includeArticle });
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Article', entityId: id, summary: `Updated article: ${titleFa}` } });
      return NextResponse.json({ item: jsonSafe(item) });
    }

    if (type === 'client') {
      const name = text(body.name, 180);
      if (!name) return NextResponse.json({ error: 'نام مشتری الزامی است.' }, { status: 400 });
      const item = await prisma.client.update({
        where: { id },
        data: {
          name,
          websiteUrl: text(body.websiteUrl, 500) || null,
          logoId: optionalId(body.logoId),
          industryFa: text(body.industryFa, 120),
          industryEn: text(body.industryEn, 120),
          descriptionFa: richText(body.descriptionFa),
          descriptionEn: richText(body.descriptionEn),
          featured: Boolean(body.featured),
          active: body.active !== false,
          sortOrder: Math.max(0, Number(body.sortOrder) || 0),
        },
        include: { logo: true },
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Client', entityId: id, summary: `Updated client: ${name}` } });
      return NextResponse.json({ item: jsonSafe(item) });
    }
    return NextResponse.json({ error: 'نوع محتوا نامعتبر است.' }, { status: 400 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    if (error instanceof Error && error.message === 'CATEGORY_REQUIRED') return NextResponse.json({ error: 'دسته‌بندی محصول را وارد کنید.' }, { status: 400 });
    if (error instanceof Error && error.message === 'CATEGORY_NOT_FOUND') return NextResponse.json({ error: 'دسته‌بندی انتخاب‌شده وجود ندارد.' }, { status: 400 });
    if (error instanceof Error && error.message === 'INVALID_FINISHING') return NextResponse.json({ error: 'یکی از گزینه‌های تکمیل انتخاب‌شده نامعتبر است.' }, { status: 400 });
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک (Slug) قبلاً برای مورد دیگری ثبت شده است.' }, { status: 409 });
    }
    console.error('[admin/content] PATCH failed:', error);
    return NextResponse.json({ error: 'ویرایش اطلاعات انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const { id, type } = await request.json();
    const entityId = text(id, 100);
    if (!entityId) return NextResponse.json({ error: 'شناسه نامعتبر است.' }, { status: 400 });
    if (type === 'product') await prisma.product.delete({ where: { id: entityId } });
    else if (type === 'article') await prisma.article.delete({ where: { id: entityId } });
    else if (type === 'client') await prisma.client.delete({ where: { id: entityId } });
    else return NextResponse.json({ error: 'نوع محتوا نامعتبر است.' }, { status: 400 });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: String(type), entityId, summary: `Deleted ${type}: ${entityId}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'حذف محتوا انجام نشد.' }, { status: 500 });
  }
}
