import { NextRequest } from 'next/server';
import { listSections, mapSection } from '@/lib/public-data';
import { SECTION_DEF_MAP } from '@/lib/sections-registry';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const page = request.nextUrl.searchParams.get('page');
    const sections = await listSections();
    const filtered = page
      ? sections.filter((section) => (SECTION_DEF_MAP[section.key]?.page ?? section.page) === page)
      : sections;
    return jsonResponse(
      { items: filtered.map((section) => mapSection(section as never)), count: filtered.length },
      { request },
    );
  } catch (error) {
    console.error('[public/v1/sections] failed:', error);
    return jsonResponse({ error: 'دریافت بخش‌های سایت انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
