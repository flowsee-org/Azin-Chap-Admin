import { NextRequest } from 'next/server';
import { loadServicesPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const services = await loadServicesPublic();
    return jsonResponse({ items: services, count: services.length }, { request });
  } catch (error) {
    console.error('[public/v1/services] failed:', error);
    return jsonResponse({ error: 'دریافت خدمات انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
