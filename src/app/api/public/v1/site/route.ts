import { NextRequest } from 'next/server';
import {
  buildSiteContent,
  loadCertificationsPublic,
  loadCompanyPublic,
  loadMachinesPublic,
  loadPortfolioPublic,
  loadServicesPublic,
  loadTestimonialsPublic,
  listSections,
  mapSection,
  navigationFromContent,
} from '@/lib/public-data';
import {
  loadArticleCategoriesPublic,
  loadArticlesList,
  loadClientsPublic,
  loadProductCategoriesPublic,
  loadProductsPublic,
} from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const [siteContent, sections, company, services, portfolio, testimonials, certifications, machines, products, productCategories, articleCategories, clients, articlesFa, articlesEn] = await Promise.all([
      buildSiteContent(),
      listSections(),
      loadCompanyPublic(),
      loadServicesPublic(),
      loadPortfolioPublic(),
      loadTestimonialsPublic(),
      loadCertificationsPublic(),
      loadMachinesPublic(),
      loadProductsPublic(),
      loadProductCategoriesPublic(),
      loadArticleCategoriesPublic(),
      loadClientsPublic(),
      loadArticlesList({ locale: 'fa' }),
      loadArticlesList({ locale: 'en' }),
    ]);

    return jsonResponse(
      {
        generatedAt: new Date().toISOString(),
        updatedAt: siteContent.updatedAt,
        content: siteContent.content,
        sections: sections.map((section) => mapSection(section as never)),
        navigation: navigationFromContent(siteContent.content),
        company,
        services,
        portfolio,
        testimonials,
        certifications,
        machines,
        products,
        productCategories,
        articles: { fa: articlesFa, en: articlesEn },
        articleCategories,
        clients,
      },
      { request },
    );
  } catch (error) {
    console.error('[public/v1/site] failed:', error);
    return jsonResponse({ error: 'دریافت محتوای کامل سایت انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
