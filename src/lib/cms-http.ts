import { NextRequest, NextResponse } from 'next/server';

/** Public origins allowed to call the headless CMS API from the browser. */
export function allowedOrigins(): string[] {
  const raw = process.env.CMS_PUBLIC_ORIGINS || '';
  const configured = raw.split(',').map((item) => item.trim().replace(/\/$/, '')).filter(Boolean);
  if (process.env.CMS_PUBLIC_ORIGIN) configured.unshift(process.env.CMS_PUBLIC_ORIGIN.replace(/\/$/, ''));
  return Array.from(new Set(configured));
}

export function corsHeaders(request?: NextRequest | Request): Record<string, string> {
  const origin = request?.headers.get('origin') || '';
  const allowed = allowedOrigins();
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cache-Control, X-Requested-With',
    Vary: 'Origin',
  };
  if (allowed.length === 0) {
    headers['Access-Control-Allow-Origin'] = '*';
  } else if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  } else if (allowed.length > 0) {
    // Non-browser/server-to-server requests have no Origin header; browsers from
    // an allowed origin get the exact origin above.
    headers['Access-Control-Allow-Origin'] = allowed[0];
  }
  return headers;
}

export function jsonResponse(body: unknown, init?: { status?: number; request?: NextRequest | Request; cache?: string }) {
  return NextResponse.json(body as Record<string, unknown>, {
    status: init?.status ?? 200,
    headers: {
      ...corsHeaders(init?.request),
      'Cache-Control': init?.cache ?? 'no-store, max-age=0',
    },
  });
}

export function optionsResponse(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);

export const optionalText = (value: unknown, max = 10000) => text(value, max) || null;

export const jsonSafe = (value: unknown): unknown => {
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = jsonSafe(val);
    }
    return result;
  }
  return value;
};
