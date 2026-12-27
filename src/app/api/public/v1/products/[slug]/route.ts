import { NextRequest } from 'next/server';
import { loadProductsPublic } from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const items = await loadProductsPublic({ slug });
    if (!items[0]) return jsonResponse({ error: 'محصول موردنظر پیدا نشد.' }, { request, status: 404 });
    return jsonResponse({ item: items[0] }, { request });
  } catch (error) {
    console.error('[public/v1/products/:slug] failed:', error);
    return jsonResponse({ error: 'دریافت محصول انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
