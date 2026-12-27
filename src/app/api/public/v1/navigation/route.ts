import { NextRequest } from 'next/server';
import { buildSiteContent, navigationFromContent } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { content } = await buildSiteContent();
    const items = navigationFromContent(content);
    return jsonResponse(
      {
        items: items.map((item) => ({
          id: item.id,
          href: item.href,
          label: { fa: item.labelFa, en: item.labelEn },
          fullLabel: { fa: item.fullLabelFa, en: item.fullLabelEn },
          labelFa: item.labelFa,
          labelEn: item.labelEn,
          visible: item.visible,
          sortOrder: item.sortOrder,
        })),
      },
      { request },
    );
  } catch (error) {
    console.error('[public/v1/navigation] failed:', error);
    return jsonResponse({ error: 'دریافت منوی سایت انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
