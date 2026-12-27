import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { mapSection } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const { key } = await params;
    const section = await prisma.contentSection.findFirst({ where: { key, active: true } });
    if (!section) return jsonResponse({ error: 'بخش موردنظر پیدا نشد.' }, { request, status: 404 });
    return jsonResponse({ item: mapSection(section as never) }, { request });
  } catch (error) {
    console.error('[public/v1/sections/:key] failed:', error);
    return jsonResponse({ error: 'دریافت بخش انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
