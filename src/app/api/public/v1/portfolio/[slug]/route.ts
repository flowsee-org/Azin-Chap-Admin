import { NextRequest } from 'next/server';
import { loadPortfolioPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const items = await loadPortfolioPublic();
    const item = items.find((project) => project.slug === slug || project.id === slug);
    if (!item) return jsonResponse({ error: 'نمونه‌کار موردنظر پیدا نشد.' }, { request, status: 404 });
    return jsonResponse({ item }, { request });
  } catch (error) {
    console.error('[public/v1/portfolio/:slug] failed:', error);
    return jsonResponse({ error: 'دریافت نمونه‌کار انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
