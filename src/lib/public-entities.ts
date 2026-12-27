import { prisma } from '@/lib/prisma';
import {
  APPROVED_PRODUCT_CATEGORY_SLUGS,
  PRODUCT_CATEGORY_MIGRATION,
  slugifyProductCategory,
} from '@/lib/product-taxonomy';

function pair<T extends { locale: 'fa' | 'en' }>(rows: T[], field: keyof T, fallback = '') {
  const fa = rows.find((row) => row.locale === 'fa');
  const en = rows.find((row) => row.locale === 'en') || fa;
  return {
    fa: String(fa?.[field] ?? fallback),
    en: String(en?.[field] ?? fa?.[field] ?? fallback),
  };
}

export async function loadProductsPublic(options: {
  slug?: string;
  category?: string;
  featured?: boolean;
  limit?: number;
} = {}) {
  const rows = await prisma.product.findMany({
    where: {
      status: 'PUBLISHED',
      publishedAt: { not: null },
      ...(options.slug ? { slug: options.slug } : {}),
      ...(options.featured ? { featured: true } : {}),
    },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { publishedAt: 'desc' }],
    ...(options.limit ? { take: Math.max(1, Math.min(options.limit, 200)) } : {}),
    include: {
      texts: true,
      category: { include: { texts: true } },
      cover: true,
      images: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
      specs: { orderBy: { sortOrder: 'asc' }, include: { texts: true } },
      features: { orderBy: { sortOrder: 'asc' }, include: { texts: true } },
      finishing: { orderBy: { sortOrder: 'asc' }, include: { option: { include: { texts: true } } } },
    },
  });

  const mapped = rows.map((row) => {
    const mappedCategory = APPROVED_PRODUCT_CATEGORY_SLUGS.has(row.category.slug) ? undefined : PRODUCT_CATEGORY_MIGRATION[row.slug];
    const categorySlug = mappedCategory ? slugifyProductCategory(mappedCategory.en) : row.category.slug;
    const categoryName = mappedCategory ?? pair(row.category.texts, 'name');
    const gallery = row.images.map((image) => image.media.publicUrl || '').filter(Boolean);
    const coverImage = row.cover?.publicUrl || gallery[0] || '';
    return {
      id: row.id,
      slug: row.slug,
      specCode: row.specCode || '',
      categorySlug,
      category: { fa: categoryName.fa, en: categoryName.en },
      categoryName,
      title: pair(row.texts, 'title'),
      shortDescription: pair(row.texts, 'summary'),
      fullDescription: pair(row.texts, 'description'),
      features: {
        fa: row.features.map((feature) => feature.texts.find((entry) => entry.locale === 'fa')?.text ?? ''),
        en: row.features.map((feature) => feature.texts.find((entry) => entry.locale === 'en')?.text ?? feature.texts.find((entry) => entry.locale === 'fa')?.text ?? ''),
      },
      specifications: row.specs.map((spec) => ({ label: pair(spec.texts, 'label'), value: pair(spec.texts, 'value') })),
      finishingOptions: row.finishing.map((entry) => pair(entry.option.texts, 'name')),
      minOrderQuantity: row.minimumOrderQty ?? 0,
      featured: row.featured,
      sortOrder: row.sortOrder,
      coverImage,
      gallery: gallery.length ? gallery : coverImage ? [coverImage] : [],
      publishedAt: row.publishedAt?.toISOString() || null,
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  const items = options.category
    ? mapped.filter((item) => item.categorySlug === options.category || item.category.fa === options.category || item.category.en === options.category)
    : mapped;
  return items;
}

export async function loadProductCategoriesPublic() {
  const rows = await prisma.productCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }],
    include: { texts: true, _count: { select: { products: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: pair(row.texts, 'name'),
    isApproved: APPROVED_PRODUCT_CATEGORY_SLUGS.has(row.slug),
    productCount: row._count.products,
  }));
}

export async function loadArticleCategoriesPublic() {
  const rows = await prisma.articleCategory.findMany({
    orderBy: [{ sortOrder: 'asc' }],
    include: { texts: true, _count: { select: { articles: true } } },
  });
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: pair(row.texts, 'name'),
    articleCount: row._count.articles,
  }));
}

function articleCopy(item: { texts: Array<{ locale: 'fa' | 'en'; title: string; excerpt: string | null; content: string; authorName: string | null }> }, locale: 'fa' | 'en') {
  return item.texts.find((entry) => entry.locale === locale) || item.texts.find((entry) => entry.locale === 'fa');
}

export async function loadArticlesList(options: { locale?: 'fa' | 'en'; featured?: boolean; limit?: number; offset?: number } = {}) {
  const locale = options.locale === 'en' ? 'en' : 'fa';
  const rows = await prisma.article.findMany({
    where: { status: 'PUBLISHED', publishedAt: { not: null }, ...(options.featured ? { featured: true } : {}) },
    orderBy: [{ featured: 'desc' }, { priority: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
    ...(options.limit ? { take: options.limit } : {}),
    ...(options.offset ? { skip: options.offset } : {}),
    include: {
      texts: { where: { locale: { in: locale === 'fa' ? ['fa'] : ['en', 'fa'] } } },
      category: { include: { texts: { where: { locale: { in: locale === 'fa' ? ['fa'] : ['en', 'fa'] } } } } },
      cover: true,
      tags: true,
    },
  });
  return rows
    .map((item) => {
      const copy = articleCopy(item, locale);
      const category =
        item.category?.texts.find((entry) => entry.locale === locale)?.name ||
        item.category?.texts.find((entry) => entry.locale === 'fa')?.name ||
        '';
      return {
        id: item.id,
        slug: item.slug,
        title: copy?.title || '',
        excerpt: copy?.excerpt || '',
        content: copy?.content || '',
        author: copy?.authorName || '',
        category,
        publishedAt: item.publishedAt?.toISOString() || item.createdAt.toISOString(),
        readTimeMinutes: item.readingMinutes || 3,
        tags: item.tags.map((tag) => tag.name),
        coverImage: item.cover?.publicUrl || '',
        featured: item.featured,
        priority: item.priority,
      };
    })
    .filter((item) => item.title);
}

export async function loadArticleBySlug(slug: string, localeInput: 'fa' | 'en' = 'fa') {
  const locale = localeInput === 'en' ? 'en' : 'fa';
  const item = await prisma.article.findFirst({
    where: { slug, status: 'PUBLISHED', publishedAt: { not: null } },
    include: {
      texts: { where: { locale: { in: locale === 'fa' ? ['fa'] : ['en', 'fa'] } } },
      category: { include: { texts: { where: { locale: { in: locale === 'fa' ? ['fa'] : ['en', 'fa'] } } } } },
      cover: true,
      tags: true,
      seo: true,
    },
  });
  const copy = item ? articleCopy(item, locale) : undefined;
  if (!item || !copy) return null;
  return {
    id: item.id,
    slug: item.slug,
    title: copy.title,
    excerpt: copy.excerpt || '',
    content: copy.content || '',
    author: copy.authorName || '',
    metaTitle: (locale === 'fa' ? item.seo?.metaTitleFa : item.seo?.metaTitleEn) || '',
    metaDescription: (locale === 'fa' ? item.seo?.metaDescriptionFa : item.seo?.metaDescriptionEn) || '',
    publishedAt: item.publishedAt?.toISOString() || item.createdAt.toISOString(),
    readTimeMinutes: item.readingMinutes || 3,
    readTime: `${item.readingMinutes || 3} ${locale === 'fa' ? 'دقیقه' : 'min read'}`,
    category:
      item.category?.texts.find((entry) => entry.locale === locale)?.name ||
      item.category?.texts.find((entry) => entry.locale === 'fa')?.name ||
      '',
    tags: item.tags.map((tag) => tag.name),
    image: item.cover?.publicUrl || '',
    featured: item.featured,
    priority: item.priority,
  };
}

export async function loadClientsPublic() {
  const rows = await prisma.client.findMany({
    where: { active: true },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    include: { logo: true },
  });
  return rows.map((item) => ({
    id: item.id,
    name: item.name,
    industry: { fa: item.industryFa ?? '', en: item.industryEn ?? item.industryFa ?? '' },
    description: { fa: item.descriptionFa ?? '', en: item.descriptionEn ?? item.descriptionFa ?? '' },
    logoUrl: item.logo?.publicUrl ?? '',
    websiteUrl: item.websiteUrl ?? '',
    featured: item.featured,
    sortOrder: item.sortOrder,
  }));
}
