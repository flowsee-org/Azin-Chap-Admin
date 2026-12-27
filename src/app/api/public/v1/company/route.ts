import { NextRequest } from 'next/server';
import { loadCompanyPublic } from '@/lib/public-data';
import { jsonResponse, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const company = await loadCompanyPublic();
    if (!company) return jsonResponse({ error: 'اطلاعات شرکت هنوز ثبت نشده است.' }, { request, status: 404 });
    return jsonResponse({ item: company }, { request });
  } catch (error) {
    console.error('[public/v1/company] failed:', error);
    return jsonResponse({ error: 'دریافت اطلاعات شرکت انجام نشد.' }, { request, status: 500 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
