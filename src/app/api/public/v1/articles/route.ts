import { NextRequest } from 'next/server';
import { loadArticlesList } from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const locale = params.get('locale') === 'en' ? 'en' : 'fa';
    const featured = params.get('featured') === '1' || params.get('featured') === 'true';
    const rawLimit = Number.parseInt(params.get('limit') ?? '', 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : undefined;
    const rawOffset = Number.parseInt(params.get('offset') ?? '', 10);
    const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? rawOffset : undefined;
    const items = await loadArticlesList({ locale, featured, limit, offset });
    return jsonResponse({ items, count: items.length }, { request });
  } catch (error) {
    console.error('[public/v1/articles] failed:', error);
    return jsonResponse({ error: 'دریافت مقالات انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
