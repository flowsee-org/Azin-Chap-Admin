import { NextRequest } from 'next/server';
import { loadProductsPublic } from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const category = params.get('category') || undefined;
    const featured = params.get('featured') === '1' || params.get('featured') === 'true';
    const rawLimit = Number.parseInt(params.get('limit') ?? '', 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : undefined;
    const items = await loadProductsPublic({ category, featured, limit });
    return jsonResponse({ items, count: items.length }, { request });
  } catch (error) {
    console.error('[public/v1/products] failed:', error);
    return jsonResponse({ error: 'دریافت محصولات انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
