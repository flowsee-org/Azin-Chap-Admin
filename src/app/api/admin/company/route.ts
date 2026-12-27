import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { richText } from '@/lib/admin-route-utils';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';

const text = (value: unknown, max = 10000) => String(value ?? '').trim().slice(0, max);
const optionalId = (value: unknown) => text(value, 100) || null;

const jsonSafe = (value: unknown): unknown => {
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

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const company = await prisma.company.findFirst({
      include: {
        translations: true,
        contacts: { orderBy: { sortOrder: 'asc' } },
        addresses: true,
        hours: { orderBy: { dayOfWeek: 'asc' } },
        metrics: { orderBy: { sortOrder: 'asc' } },
        logo: true,
      },
    });
    if (!company) {
      return NextResponse.json({ error: 'شرکت پیدا نشد.' }, { status: 404 });
    }
    return NextResponse.json(jsonSafe({ item: company }));
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'دریافت اطلاعات شرکت انجام نشد.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    const body = await request.json();
    const brandName = text(body.brandName, 180);
    if (!brandName) return NextResponse.json({ error: 'نام برند الزامی است.' }, { status: 400 });

    const existing = await prisma.company.findFirst();
    if (!existing) {
      return NextResponse.json({ error: 'شرکت پیدا نشد.' }, { status: 404 });
    }

    const company = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.company.update({
        where: { id: existing.id },
        data: {
          brandName,
          legalName: optionalId(body.legalName),
          websiteUrl: optionalId(body.websiteUrl),
          foundedYear: body.foundedYear ? Math.max(1900, Math.min(2100, Number(body.foundedYear))) : null,
          logoId: optionalId(body.logoId),
        },
      });

      await Promise.all([
        tx.companyText.upsert({
          where: { companyId_locale: { companyId: existing.id, locale: 'fa' } },
          create: { companyId: existing.id, locale: 'fa', tagline: optionalId(body.taglineFa), aboutShort: richText(body.aboutShortFa) || null, aboutLong: richText(body.aboutLongFa) || null, mission: richText(body.missionFa) || null, vision: richText(body.visionFa) || null },
          update: { tagline: optionalId(body.taglineFa), aboutShort: richText(body.aboutShortFa) || null, aboutLong: richText(body.aboutLongFa) || null, mission: richText(body.missionFa) || null, vision: richText(body.visionFa) || null },
        }),
        tx.companyText.upsert({
          where: { companyId_locale: { companyId: existing.id, locale: 'en' } },
          create: { companyId: existing.id, locale: 'en', tagline: optionalId(body.taglineEn), aboutShort: richText(body.aboutShortEn) || null, aboutLong: richText(body.aboutLongEn) || null, mission: richText(body.missionEn) || null, vision: richText(body.visionEn) || null },
          update: { tagline: optionalId(body.taglineEn), aboutShort: richText(body.aboutShortEn) || null, aboutLong: richText(body.aboutLongEn) || null, mission: richText(body.missionEn) || null, vision: richText(body.visionEn) || null },
        }),
      ]);

      await tx.contactChannel.deleteMany({ where: { companyId: existing.id } });
      if (Array.isArray(body.contacts)) {
        await tx.contactChannel.createMany({
          data: body.contacts.map((c: any, i: number) => ({
            companyId: existing.id,
            type: text(c.type, 50) || 'phone',
            label: optionalId(c.label),
            value: text(c.value, 200),
            isPrimary: c.isPrimary === true,
            isPublic: c.isPublic !== false,
            sortOrder: Math.max(0, Number(c.sortOrder) || i),
          })),
        });
      }

      await tx.address.deleteMany({ where: { companyId: existing.id } });
      if (Array.isArray(body.addresses)) {
        await tx.address.createMany({
          data: body.addresses.map((a: any, i: number) => ({
            companyId: existing.id,
            kind: text(a.kind, 50) || 'office',
            label: optionalId(a.label),
            addressFa: optionalId(a.addressFa),
            addressEn: optionalId(a.addressEn),
            city: optionalId(a.city),
            region: optionalId(a.region),
            country: optionalId(a.country),
            postalCode: optionalId(a.postalCode),
            latitude: a.latitude != null ? parseFloat(String(a.latitude)) : null,
            longitude: a.longitude != null ? parseFloat(String(a.longitude)) : null,
            mapUrl: optionalId(a.mapUrl),
            isPublic: a.isPublic !== false,
          })),
        });
      }

      await tx.businessHour.deleteMany({ where: { companyId: existing.id } });
      if (Array.isArray(body.hours)) {
        await tx.businessHour.createMany({
          data: body.hours.map((h: any) => ({
            companyId: existing.id,
            dayOfWeek: Math.max(0, Math.min(6, Number(h.dayOfWeek) || 0)),
            opensAt: optionalId(h.opensAt),
            closesAt: optionalId(h.closesAt),
            isClosed: h.isClosed === true,
            noteFa: optionalId(h.noteFa),
            noteEn: optionalId(h.noteEn),
          })),
        });
      }

      await tx.companyMetric.deleteMany({ where: { companyId: existing.id } });
      if (Array.isArray(body.metrics)) {
        await tx.companyMetric.createMany({
          data: body.metrics.map((m: any, i: number) => ({
            companyId: existing.id,
            key: text(m.key, 100) || `metric-${i}`,
            value: m.value != null ? parseFloat(String(m.value)) : 0,
            labelFa: text(m.labelFa, 100),
            labelEn: text(m.labelEn, 100),
            suffixFa: optionalId(m.suffixFa),
            suffixEn: optionalId(m.suffixEn),
            sortOrder: Math.max(0, Number(m.sortOrder) || i),
            visible: m.visible !== false,
          })),
        });
      }

      return tx.company.findUnique({
        where: { id: existing.id },
        include: { translations: true, contacts: true, addresses: true, hours: true, metrics: true, logo: true },
      });
    });

    await prisma.auditLog.create({ data: { userId: admin.id, action: 'UPDATE', entityType: 'Company', entityId: existing.id, summary: `Updated company: ${brandName}` } });
    return NextResponse.json({ item: jsonSafe(company) });
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    return NextResponse.json({ error: 'ویرایش شرکت انجام نشد.' }, { status: 500 });
  }
}
