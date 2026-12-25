import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { jsonSafe, slugify, text } from '@/lib/admin-route-utils';

export const runtime = 'nodejs';

type Kind = 'product' | 'article';

function parseKind(value: unknown): Kind | null {
  return value === 'product' || value === 'article' ? value : null;
}

export async function GET() {
  try {
    await requireAdmin();
    const [productCategories, articleCategories] = await Promise.all([
      prisma.productCategory.findMany({
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
        include: { texts: true, _count: { select: { products: true } } },
      }),
      prisma.articleCategory.findMany({
        orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
        include: { texts: true, _count: { select: { articles: true } } },
      }),
    ]);
    return NextResponse.json(jsonSafe({ productCategories, articleCategories }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    console.error('[admin/categories] GET failed:', error);
    return NextResponse.json({ error: 'دریافت دسته‌بندی‌ها انجام نشد.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const kind = parseKind(body.kind);
    if (!kind) return NextResponse.json({ error: 'نوع دسته‌بندی نامعتبر است.' }, { status: 400 });
    const nameFa = text(body.nameFa, 180);
    const nameEn = text(body.nameEn, 180);
    if (!nameFa && !nameEn) return NextResponse.json({ error: 'نام دسته‌بندی را وارد کنید.' }, { status: 400 });
    const slug = slugify(text(body.slug, 120) || nameEn || nameFa);
    const descriptionFa = text(body.descriptionFa, 1000) || null;
    const descriptionEn = text(body.descriptionEn, 1000) || null;
    const sortOrder = Math.max(0, Number(body.sortOrder) || 0);
    const faName = nameFa || nameEn;
    const enName = nameEn || nameFa;

    if (kind === 'product') {
      const item = await prisma.productCategory.create({
        data: {
          slug,
          sortOrder,
          active: body.active !== false,
          texts: {
            create: [
              { locale: 'fa', name: faName, description: descriptionFa },
              { locale: 'en', name: enName, description: descriptionEn },
            ],
          },
        },
        include: { texts: true, _count: { select: { products: true } } },
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'ProductCategory', entityId: item.id, summary: `Created product category: ${faName}` } });
      return NextResponse.json({ item: jsonSafe(item) }, { status: 201 });
    }

    const item = await prisma.articleCategory.create({
      data: {
        slug,
        sortOrder,
        texts: {
          create: [
            { locale: 'fa', name: faName, description: descriptionFa },
            { locale: 'en', name: enName, description: descriptionEn },
          ],
        },
      },
      include: { texts: true, _count: { select: { articles: true } } },
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CREATE', entityType: 'ArticleCategory', entityId: item.id, summary: `Created article category: ${faName}` } });
    return NextResponse.json({ item: jsonSafe(item) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک قبلاً برای دسته‌بندی دیگری ثبت شده است.' }, { status: 409 });
    }
    console.error('[admin/categories] POST failed:', error);
    return NextResponse.json({ error: 'ذخیره دسته‌بندی انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const kind = parseKind(body.kind);
    const id = text(body.id, 100);
    if (!kind) return NextResponse.json({ error: 'نوع دسته‌بندی نامعتبر است.' }, { status: 400 });
    if (!id) return NextResponse.json({ error: 'شناسه دسته‌بندی الزامی است.' }, { status: 400 });
    const nameFa = text(body.nameFa, 180);
    const nameEn = text(body.nameEn, 180);
    if (!nameFa && !nameEn) return NextResponse.json({ error: 'نام دسته‌بندی را وارد کنید.' }, { status: 400 });
    const faName = nameFa || nameEn;
    const enName = nameEn || nameFa;
    const slug = slugify(text(body.slug, 120) || enName || faName);
    const descriptionFa = text(body.descriptionFa, 1000) || null;
    const descriptionEn = text(body.descriptionEn, 1000) || null;
    const sortOrder = Math.max(0, Number(body.sortOrder) || 0);

    if (kind === 'product') {
      const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        await tx.productCategory.update({
          where: { id },
          data: { slug, sortOrder, active: body.active !== false },
        });
        await Promise.all([
          tx.productCategoryText.upsert({
            where: { categoryId_locale: { categoryId: id, locale: 'fa' } },
            create: { categoryId: id, locale: 'fa', name: faName, description: descriptionFa },
            update: { name: faName, description: descriptionFa },
          }),
          tx.productCategoryText.upsert({
            where: { categoryId_locale: { categoryId: id, locale: 'en' } },
            create: { categoryId: id, locale: 'en', name: enName, description: descriptionEn },
            update: { name: enName, description: descriptionEn },
          }),
        ]);
        return tx.productCategory.findUnique({ where: { id }, include: { texts: true, _count: { select: { products: true } } } });
      });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'ProductCategory', entityId: id, summary: `Updated product category: ${faName}` } });
      return NextResponse.json({ item: jsonSafe(item) });
    }

    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.articleCategory.update({ where: { id }, data: { slug, sortOrder } });
      await Promise.all([
        tx.articleCategoryText.upsert({
          where: { categoryId_locale: { categoryId: id, locale: 'fa' } },
          create: { categoryId: id, locale: 'fa', name: faName, description: descriptionFa },
          update: { name: faName, description: descriptionFa },
        }),
        tx.articleCategoryText.upsert({
          where: { categoryId_locale: { categoryId: id, locale: 'en' } },
          create: { categoryId: id, locale: 'en', name: enName, description: descriptionEn },
          update: { name: enName, description: descriptionEn },
        }),
      ]);
      return tx.articleCategory.findUnique({ where: { id }, include: { texts: true, _count: { select: { articles: true } } } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'ArticleCategory', entityId: id, summary: `Updated article category: ${faName}` } });
    return NextResponse.json({ item: jsonSafe(item) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این نامک قبلاً برای دسته‌بندی دیگری ثبت شده است.' }, { status: 409 });
    }
    console.error('[admin/categories] PATCH failed:', error);
    return NextResponse.json({ error: 'ویرایش دسته‌بندی انجام نشد.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const kind = parseKind(body.kind);
    const id = text(body.id, 100);
    if (!kind || !id) return NextResponse.json({ error: 'شناسه یا نوع دسته‌بندی نامعتبر است.' }, { status: 400 });

    if (kind === 'product') {
      const category = await prisma.productCategory.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
      if (!category) return NextResponse.json({ error: 'دسته‌بندی پیدا نشد.' }, { status: 404 });
      if (category._count.products > 0) {
        return NextResponse.json({ error: 'این دسته‌بندی دارای محصول است؛ ابتدا محصولات آن را به دسته دیگری منتقل کنید.' }, { status: 409 });
      }
      await prisma.productCategory.delete({ where: { id } });
      await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'ProductCategory', entityId: id, summary: `Deleted product category: ${category.slug}` } });
      return NextResponse.json({ ok: true });
    }

    const category = await prisma.articleCategory.findUnique({ where: { id }, include: { _count: { select: { articles: true } } } });
    if (!category) return NextResponse.json({ error: 'دسته‌بندی پیدا نشد.' }, { status: 404 });
    if (category._count.articles > 0) {
      return NextResponse.json({ error: 'این دسته‌بندی دارای مقاله است؛ ابتدا دسته مقالات آن را تغییر دهید.' }, { status: 409 });
    }
    await prisma.articleCategory.delete({ where: { id } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'DELETE', entityType: 'ArticleCategory', entityId: id, summary: `Deleted article category: ${category.slug}` } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    console.error('[admin/categories] DELETE failed:', error);
    return NextResponse.json({ error: 'حذف دسته‌بندی انجام نشد.' }, { status: 500 });
  }
}

