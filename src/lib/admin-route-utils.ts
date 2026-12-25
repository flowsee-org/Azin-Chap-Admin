import { prisma } from '@/lib/prisma';
import { sanitizeArticleHtml } from '@/lib/article-html';

export const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);
export const optionalId = (value: unknown, max = 200) => text(value, max) || null;
export const richText = (value: unknown, max = 12000) => sanitizeArticleHtml(text(value, max));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const HTML_TAG_PATTERN = /<\/?[a-z][\w-]*(\s[^>]*)?>/i;

/** Section/site JSON stores rich copy alongside plain labels, so only HTML-like strings are sanitized. */
export function sanitizeRichStrings(value: unknown): unknown {
  if (typeof value === 'string') {
    return HTML_TAG_PATTERN.test(value) ? sanitizeArticleHtml(value) : value;
  }
  if (Array.isArray(value)) return value.map(sanitizeRichStrings);
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) result[key] = sanitizeRichStrings(child);
    return result;
  }
  return value;
}

export const jsonSafe = (value: unknown): unknown => {
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === 'object') {
    // Prisma Decimal instances expose a numeric toJSON(); run it before walking keys
    // so metrics/coordinates reach the admin UI as numbers instead of internal fields.
    const toJSON = (value as { toJSON?: unknown }).toJSON;
    if (typeof toJSON === 'function') return jsonSafe(toJSON.call(value));
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = jsonSafe(val);
    }
    return result;
  }
  return value;
};

export function slugify(value: string) {
  return (
    value
      .normalize('NFKD')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90) || `item-${Date.now()}`
  );
}

export function parseSpecs(value: unknown): Array<{ label: string; value: string }> {
  if (typeof value === 'string') {
    return value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, ...rest] = line.split('|');
        return { label: label.trim().slice(0, 160), value: rest.join('|').trim().slice(0, 500) };
      })
      .filter((item) => item.label || item.value);
  }
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({ label: text(item.label, 160), value: text(item.value, 500) }))
    .filter((item) => item.label || item.value)
    .slice(0, 100);
}

export type PairedSpec = { labelFa: string; valueFa: string; labelEn: string; valueEn: string };

/** Parse paired bilingual spec rows. Falls back to `specsFa` / `specsEn` when `specs` is not supplied. */
export function parsePairedSpecs(value: unknown, fallbackFa?: unknown, fallbackEn?: unknown): PairedSpec[] {
  if (Array.isArray(value)) {
    const rows = value
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        labelFa: text(item.labelFa ?? item.label, 160),
        valueFa: text(item.valueFa ?? item.value, 500),
        labelEn: text(item.labelEn, 160),
        valueEn: text(item.valueEn, 500),
      }))
      .filter((item) => item.labelFa || item.valueFa || item.labelEn || item.valueEn)
      .slice(0, 100);
    if (rows.length) return rows;
  }
  const fa = parseSpecs(fallbackFa);
  const en = parseSpecs(fallbackEn);
  const length = Math.max(fa.length, en.length);
  return Array.from({ length }, (_, index) => ({
    labelFa: fa[index]?.label || '',
    valueFa: fa[index]?.value || '',
    labelEn: en[index]?.label || '',
    valueEn: en[index]?.value || '',
  })).filter((item) => item.labelFa || item.valueFa || item.labelEn || item.valueEn);
}

export type TextPair = { textFa: string; textEn: string };

export function parseTextPairs(value: unknown, max = 100): TextPair[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> | string => typeof item === 'string' || (typeof item === 'object' && item !== null))
    .map((item) => {
      if (typeof item === 'string') return { textFa: text(item, 1000), textEn: '' };
      return {
        textFa: text(item.textFa ?? item.fa ?? item.text, 1000),
        textEn: text(item.textEn ?? item.en, 1000),
      };
    })
    .filter((item) => item.textFa || item.textEn)
    .slice(0, max);
}

export function parseIdList(value: unknown, max = 100): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > max) return null;
  if (value.some((id) => typeof id !== 'string' || !id.trim())) return null;
  return Array.from(new Set((value as string[]).map((id) => id.trim())));
}

export async function allImageMediaExist(ids: string[]) {
  if (!ids.length) return true;
  const count = await prisma.media.count({ where: { id: { in: ids }, type: 'IMAGE' } });
  return count === ids.length;
}

export async function allRecordsExist(model: 'machine' | 'service' | 'client' | 'finishingOption' | 'product' | 'productCategory' | 'articleCategory', ids: string[]) {
  if (!ids.length) return true;
  // Prisma delegates share the same count signature; switch for type safety.
  switch (model) {
    case 'machine':
      return (await prisma.machine.count({ where: { id: { in: ids } } })) === ids.length;
    case 'service':
      return (await prisma.service.count({ where: { id: { in: ids } } })) === ids.length;
    case 'client':
      return (await prisma.client.count({ where: { id: { in: ids } } })) === ids.length;
    case 'finishingOption':
      return (await prisma.finishingOption.count({ where: { id: { in: ids } } })) === ids.length;
    case 'product':
      return (await prisma.product.count({ where: { id: { in: ids } } })) === ids.length;
    case 'productCategory':
      return (await prisma.productCategory.count({ where: { id: { in: ids } } })) === ids.length;
    case 'articleCategory':
      return (await prisma.articleCategory.count({ where: { id: { in: ids } } })) === ids.length;
  }
}

export function parseOptionalInt(value: unknown, min = 0, max = 999999) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Math.trunc(Number(value));
  if (!Number.isFinite(parsed)) return null;
  return Math.max(min, Math.min(max, parsed));
}

export async function writeAuditLog(input: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}) {
  await prisma.auditLog.create({ data: input }).catch(() => undefined);
}
