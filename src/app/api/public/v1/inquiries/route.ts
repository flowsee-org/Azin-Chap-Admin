import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendInquiryNotification, type InquiryMailAttachment } from '@/lib/inquiry-mail';
import { BASE_PATH } from '@/lib/assets';
import { corsHeaders, optionsResponse } from '@/lib/cms-http';

function jsonCors(request: NextRequest, body: unknown, init?: { status?: number }) {
  return NextResponse.json(body as Record<string, unknown>, { status: init?.status ?? 200, headers: { ...corsHeaders(request), 'Cache-Control': 'no-store, max-age=0' } });
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const normalizeDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

const text = (value: unknown, max = 5000) => String(value ?? '').trim().slice(0, max);
const MAX_FILE_BYTES = 5 * 1024 * 1024;
// 5 files x 5 MB each, so the combined cap is 25 MB (matches the public site form).
const MAX_TOTAL_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 5;
const FILE_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
const SUBJECT_CODES = new Set(['order', 'sales', 'management', 'feedback']);

function validFile(type: string, bytes: Buffer) {
  if (type === 'application/pdf') return bytes.length > 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  if (type === 'image/jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === 'image/webp') return bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (type === 'image/avif') return bytes.length > 12 && bytes.toString('ascii', 4, 12).includes('ftypavif');
  return false;
}

/** Bots tend to fill every field, including this one. */
const isLikelySpam = (body: Record<string, unknown>) => Boolean(text(body.website ?? body.honeypot, 200));

export async function POST(request: NextRequest) {
  const writtenFiles: string[] = [];
  const uploadDirectory = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads'));

  try {
    let body: Record<string, unknown>;
    let files: File[] = [];
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      let form: FormData;
      try {
        form = await request.formData();
      } catch (error) {
        console.error('[public/inquiries] multipart parsing failed:', error);
        return jsonCors(request, { error: 'دریافت فایل ناموفق بود. حجم فایل‌ها را بررسی کنید و دوباره تلاش کنید.' }, { status: 400 });
      }
      const payload = form.get('payload');
      if (typeof payload !== 'string') {
        return jsonCors(request, { error: 'اطلاعات درخواست نامعتبر است.' }, { status: 400 });
      }
      try {
        body = JSON.parse(payload) as Record<string, unknown>;
      } catch {
        return jsonCors(request, { error: 'اطلاعات فرم قابل خواندن نیست.' }, { status: 400 });
      }
      files = form.getAll('attachments').filter((entry): entry is File => entry instanceof File);
    } else {
      let parsed: unknown;
      try {
        parsed = await request.json();
      } catch {
        return jsonCors(request, { error: 'اطلاعات فرم قابل خواندن نیست.' }, { status: 400 });
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return jsonCors(request, { error: 'درخواست نامعتبر است.' }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    }

    if (isLikelySpam(body)) {
      console.warn('[public/inquiries] rejected submission: honeypot field was populated');
      return jsonCors(request, { ok: false, error: 'ارسال درخواست تأیید نشد. صفحه را تازه‌سازی کنید و دوباره تلاش کنید.' }, { status: 400 });
    }

    if (files.length > MAX_FILES) {
      return jsonCors(request, { error: 'حداکثر ۵ فایل می‌توانید ضمیمه کنید.' }, { status: 413 });
    }

    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES || files.some((file) => file.size <= 0 || file.size > MAX_FILE_BYTES)) {
      return jsonCors(request, { error: 'حجم هر فایل حداکثر ۵ مگابایت و مجموع فایل‌ها حداکثر ۲۵ مگابایت است.' }, { status: 413 });
    }

    const firstName = text(body.firstName ?? body.name, 80);
    const lastName = text(body.lastName, 80);
    const fullName = text([firstName, lastName].filter(Boolean).join(' '), 160);
    const subject = text(body.subject, 120);
    const subjectCode = text(body.subjectCode, 24);
    const companyName = text(body.company, 160);
    const rawPhone = normalizeDigits(text(body.phone, 40));
    const email = text(body.email, 160).toLowerCase();
    const product = text(body.product ?? body.serviceSlug, 240);
    const quantity = text(body.quantity, 120);
    const message = text(body.message, 5000);
    const source = text(body.source, 40) || 'CONTACT_PAGE';
    const locale = body.locale === 'en' ? 'en' : 'fa';

    if (firstName.length < 2 || fullName.length < 2) {
      return jsonCors(request, { error: 'نام و نام خانوادگی را وارد کنید.' }, { status: 400 });
    }
    if (body.name === undefined && lastName.length < 2) {
      return jsonCors(request, { error: 'نام خانوادگی را وارد کنید.' }, { status: 400 });
    }
    const digits = (rawPhone.match(/\d/g) ?? []).length;
    // Same rule as the public site form (ContactInquiryForm.validate).
    if (!/^[0-9+\-\s()]{7,20}$/.test(rawPhone) || digits < 7) {
      return jsonCors(request, { error: 'شماره تماس معتبر وارد کنید.' }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonCors(request, { error: 'فرمت پست الکترونیک صحیح نیست.' }, { status: 400 });
    }
    if (!SUBJECT_CODES.has(subjectCode)) {
      return jsonCors(request, { error: 'موضوع درخواست را انتخاب کنید.' }, { status: 400 });
    }
    if (!subject) {
      return jsonCors(request, { error: 'موضوع درخواست را انتخاب کنید.' }, { status: 400 });
    }



    // Validate every attachment before writing any file or creating database rows.
    const preparedFiles: Array<{ file: File; extension: string; bytes: Buffer; filename: string }> = [];
    for (const file of files) {
      const extension = FILE_TYPES[file.type];
      if (!extension) return jsonCors(request, { error: 'فرمت مجاز فایل‌ها PDF، JPG، PNG، WebP و AVIF است.' }, { status: 415 });
      const bytes = Buffer.from(await file.arrayBuffer());
      if (!validFile(file.type, bytes)) {
        return jsonCors(request, { error: 'محتوای یکی از فایل‌ها با فرمت اعلام‌شده مطابقت ندارد.' }, { status: 415 });
      }
      preparedFiles.push({ file, extension, bytes, filename: `${randomUUID()}.${extension}` });
    }

    await mkdir(uploadDirectory, { recursive: true });
    for (const entry of preparedFiles) {
      await writeFile(path.join(uploadDirectory, entry.filename), entry.bytes, { flag: 'wx' });
      writtenFiles.push(path.join(uploadDirectory, entry.filename));
    }

    const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    const forwardedProto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');
    const fallbackOrigin = request.nextUrl.origin || (forwardedHost ? `${forwardedProto}://${forwardedHost}` : '');
    const publicOrigin = (process.env.CMS_PUBLIC_URL || process.env.ADMIN_PUBLIC_URL || fallbackOrigin).replace(/\/$/, '');

    const trackingCode = `AC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const inquiry = await prisma.$transaction(async (tx) => {
      const mediaRecords: Array<{ id: string }> = [];
      for (const { file, filename } of preparedFiles) {
        const media = await tx.media.create({
          data: {
            type: file.type.startsWith('image/') ? 'IMAGE' : 'DOCUMENT',
            storageProvider: 'local',
            storageKey: filename,
            publicUrl: `${publicOrigin}${BASE_PATH}/api/media/${filename}`,
            originalName: file.name.slice(0, 255),
            mimeType: file.type,
            fileSize: BigInt(file.size),
          },
          select: { id: true },
        });
        mediaRecords.push(media);
      }

      return tx.contactInquiry.create({
        data: {
          trackingCode,
          status: 'NEW',
          source,
          fullName,
          lastName: lastName || null,
          subject: subject || null,
          companyName: companyName || null,
          phoneNumber: rawPhone,
          email: email || null,
          serviceSlug: product || null,
          requestedQuantity: quantity || null,
          message:
            message ||
            [subject ? `موضوع: ${subject}` : '', `درخواست استعلام${product ? ` برای ${product}` : ''}`]
              .filter(Boolean)
              .join(' — '),
          locale,
          attachments: { create: mediaRecords.map((media) => ({ mediaId: media.id })) },
        },
        select: { id: true, trackingCode: true },
      });
    });

    const mailAttachments: InquiryMailAttachment[] = preparedFiles.map(({ file, bytes }) => ({
      filename: file.name.slice(0, 255),
      content: bytes,
      contentType: file.type,
    }));
    const mailStatus = await sendInquiryNotification({
      trackingCode: inquiry.trackingCode,
      firstName,
      lastName,
      phone: rawPhone,
      email,
      subject,
      product,
      message,
      source,
      locale,
      attachments: mailAttachments,
    });

    console.info('[public/inquiries] saved', { id: inquiry.id, trackingCode: inquiry.trackingCode, source, mailStatus });
    return jsonCors(request, { ok: true, trackingCode: inquiry.trackingCode }, { status: 201 });
  } catch (error) {
    console.error('[public/inquiries] submission failed:', error);
    await Promise.all(writtenFiles.map((filePath) => unlink(filePath).catch(() => undefined)));

    const failure = error as NodeJS.ErrnoException & { code?: string };
    let message = 'خطای غیرمنتظره هنگام ثبت درخواست رخ داد. چند دقیقه بعد دوباره تلاش کنید.';
    if (failure.code === 'ENOSPC' || failure.code === 'EACCES' || failure.code === 'EROFS') {
      message = 'فضای ذخیره‌سازی فایل‌ها در دسترس نیست. بدون فایل تلاش کنید یا با پشتیبانی تماس بگیرید.';
    } else if (failure.code?.startsWith('P')) {
      message = `پایگاه داده نتوانست درخواست را ذخیره کند (کد ${failure.code}). اطلاعات فرم ثبت نشده است.`;
    } else if (error instanceof Error && /formdata|multipart|body/i.test(error.message)) {
      message = 'دریافت فایل‌ها ناموفق بود؛ احتمالاً حجم مجموع فایل‌ها از محدودیت سرور بیشتر است.';
    }

    return jsonCors(request, { error: message }, { status: 500 });
  }
}
