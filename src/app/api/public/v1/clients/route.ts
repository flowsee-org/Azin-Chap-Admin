import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const rows = await prisma.client.findMany({
      where: { active: true },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      include: { logo: true },
    });
    return jsonResponse(
      {
        items: rows.map((item) => ({
          id: item.id,
          name: item.name,
          industry: { fa: item.industryFa ?? '', en: item.industryEn ?? item.industryFa ?? '' },
          description: { fa: item.descriptionFa ?? '', en: item.descriptionEn ?? item.descriptionFa ?? '' },
          logoUrl: item.logo?.publicUrl ?? '',
          websiteUrl: item.websiteUrl ?? '',
          featured: item.featured,
          sortOrder: item.sortOrder,
        })),
        count: rows.length,
      },
      { request },
    );
  } catch (error) {
    console.error('[public/v1/clients] failed:', error);
    return jsonResponse({ error: 'دریافت مشتریان انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
