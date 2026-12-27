import { NextRequest } from 'next/server';
import { loadTestimonialsPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const items = await loadTestimonialsPublic();
    return jsonResponse({ items, count: items.length }, { request });
  } catch (error) {
    console.error('[public/v1/testimonials] failed:', error);
    return jsonResponse({ error: 'دریافت نظرات مشتریان انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
