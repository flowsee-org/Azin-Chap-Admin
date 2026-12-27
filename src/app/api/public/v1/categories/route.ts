import { NextRequest } from 'next/server';
import { loadProductCategoriesPublic } from '@/lib/public-entities';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const items = await loadProductCategoriesPublic();
    return jsonResponse({ items, count: items.length }, { request });
  } catch (error) {
    console.error('[public/v1/categories] failed:', error);
    return jsonResponse({ error: 'دریافت دسته‌بندی‌ها انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
