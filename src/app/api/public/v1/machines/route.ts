import { NextRequest } from 'next/server';
import { loadMachinesPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get('category');
    const items = await loadMachinesPublic();
    const filtered = category ? items.filter((item) => item.category.fa === category || item.category.en === category) : items;
    return jsonResponse({ items: filtered, count: filtered.length }, { request });
  } catch (error) {
    console.error('[public/v1/machines] failed:', error);
    return jsonResponse({ error: 'دریافت دستگاه‌ها انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
