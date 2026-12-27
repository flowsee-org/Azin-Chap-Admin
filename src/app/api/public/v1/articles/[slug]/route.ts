import { NextRequest } from 'next/server';
import { loadArticleBySlug } from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const locale = request.nextUrl.searchParams.get('locale') === 'en' ? 'en' : 'fa';
    const item = await loadArticleBySlug(slug, locale);
    if (!item) return jsonResponse({ error: 'مقاله پیدا نشد.' }, { request, status: 404 });
    return jsonResponse({ item }, { request });
  } catch (error) {
    console.error('[public/v1/articles/:slug] failed:', error);
    return jsonResponse({ error: 'دریافت مقاله انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
