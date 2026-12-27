import { NextRequest } from 'next/server';
import { buildSiteContent } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const payload = await buildSiteContent();
    return jsonResponse({ content: payload.content, updatedAt: payload.updatedAt }, { request });
  } catch (error) {
    console.error('[public/v1/site-content] failed:', error);
    return jsonResponse(
      { content: { fa: {}, en: {} }, updatedAt: null },
      { request, status: 500, cache: 'no-store, max-age=0' },
    );
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
