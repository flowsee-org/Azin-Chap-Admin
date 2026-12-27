import { NextRequest } from 'next/server';
import { loadPortfolioPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const featured = request.nextUrl.searchParams.get('featured');
    const items = await loadPortfolioPublic();
    const filtered = featured === '1' || featured === 'true' ? items.filter((item) => item.featured) : items;
    return jsonResponse({ items: filtered, count: filtered.length }, { request });
  } catch (error) {
    console.error('[public/v1/portfolio] failed:', error);
    return jsonResponse({ error: 'دریافت نمونه‌کارها انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
