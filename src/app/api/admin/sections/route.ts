import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { sanitizeRichStrings } from '@/lib/admin-route-utils';
import { SECTION_DEF_MAP } from '@/lib/sections-registry';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';

const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function jsonSafe(value: unknown): unknown {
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
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const key = text(request.nextUrl.searchParams.get('key'), 120);
    if (key) {
      const section = await prisma.contentSection.findUnique({
        where: { key },
        include: { revisions: { orderBy: { createdAt: 'desc' }, take: 20 } },
      });
      if (!section) return NextResponse.json({ error: 'بخش موردنظر پیدا نشد.' }, { status: 404 });
      return NextResponse.json(jsonSafe({ item: section }));
    }
    const page = text(request.nextUrl.searchParams.get('page'), 80);
    if (page) {
      const defKeys = Object.values(SECTION_DEF_MAP)
        .filter((def) => def.page === page)
        .map((def) => def.key);
      const items = await prisma.contentSection.findMany({
        where: { OR: [{ page }, { key: { in: defKeys } }] },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      return NextResponse.json(jsonSafe({ items }));
    }
    const items = await prisma.contentSection.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return NextResponse.json(jsonSafe({ items }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    console.error('[admin/sections] GET failed:', error);
    return NextResponse.json({ error: 'دریافت بخش‌های سایت انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'اطلاعات ارسالی قابل خواندن نیست.' }, { status: 400 });
    }

    const key = text(body.key, 120);
    if (!key) return NextResponse.json({ error: 'کلید بخش الزامی است.' }, { status: 400 });

    const existing = await prisma.contentSection.findUnique({ where: { key } });
    if (!existing) return NextResponse.json({ error: 'بخش موردنظر پیدا نشد.' }, { status: 404 });

    const nextFa = body.dataFa !== undefined ? sanitizeRichStrings(body.dataFa) : existing.dataFa;
    const nextEn = body.dataEn !== undefined ? sanitizeRichStrings(body.dataEn) : existing.dataEn;
    if (!isRecord(nextFa) || !isRecord(nextEn)) {
      return NextResponse.json({ error: 'ساختار محتوای هر زبان باید یک شیء معتبر باشد.' }, { status: 400 });
    }
    if (JSON.stringify(nextFa).length > 2_000_000 || JSON.stringify(nextEn).length > 2_000_000) {
      return NextResponse.json({ error: 'حجم محتوای این بخش بیش از حد مجاز است.' }, { status: 413 });
    }

    const item = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.contentRevision.create({
        data: {
          sectionKey: key,
          action: body.restore === true ? 'RESTORE' : 'UPDATE',
          dataFa: existing.dataFa as Prisma.InputJsonValue,
          dataEn: existing.dataEn as Prisma.InputJsonValue,
          userId: admin.id,
        },
      });
      return tx.contentSection.update({
        where: { key },
        data: {
          dataFa: nextFa as Prisma.InputJsonValue,
          dataEn: nextEn as Prisma.InputJsonValue,
          ...(typeof body.active === 'boolean' ? { active: body.active } : {}),
          updatedById: admin.id,
        },
      });
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'UPDATE',
        entityType: 'ContentSection',
        entityId: item.id,
        summary: `Updated section: ${key}`,
      },
    });

    return NextResponse.json(jsonSafe({ item }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    console.error('[admin/sections] PATCH failed:', error);
    return NextResponse.json({ error: 'ذخیره بخش انجام نشد. لطفاً مقادیر را بررسی کنید.' }, { status: 500 });
  }
}
