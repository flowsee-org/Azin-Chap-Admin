import { NextRequest } from 'next/server';
import { loadServicesPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const services = await loadServicesPublic();
    const item = services.find((service) => service.slug === slug || service.id === slug);
    if (!item) return jsonResponse({ error: 'خدمت موردنظر پیدا نشد.' }, { request, status: 404 });
    return jsonResponse({ item }, { request });
  } catch (error) {
    console.error('[public/v1/services/:slug] failed:', error);
    return jsonResponse({ error: 'دریافت خدمت انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
