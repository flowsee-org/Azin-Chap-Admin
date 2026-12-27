import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isSameOrigin, requireAdmin } from '@/lib/admin-auth';
import { prisma } from '@/lib/prisma';
import { BASE_PATH } from '@/lib/assets';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Vercel Functions reject request bodies above ~4.5 MB, so keep uploads safely below that.
const MAX_BYTES = 4 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

function hasValidSignature(type: string, bytes: Buffer) {
  if (type === 'image/jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === 'image/webp') return bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (type === 'image/avif') return bytes.length > 12 && bytes.toString('ascii', 4, 12).includes('ftypavif');
  if (type === 'image/gif') return bytes.length > 6 && ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6));
  if (type === 'application/pdf') return bytes.length > 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  if (type === 'video/mp4') return bytes.length > 12 && bytes.toString('ascii', 4, 8) === 'ftyp';
  if (type === 'video/webm') return bytes.length > 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (!isSameOrigin(request)) {
      return NextResponse.json({ error: 'درخواست نامعتبر است.' }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'فایلی انتخاب نشده است.' }, { status: 400 });
    if (file.size <= 0) return NextResponse.json({ error: 'فایل انتخاب‌شده خالی است.' }, { status: 400 });
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'حجم فایل بیش از ۴ مگابایت است. تصویر را کوچک‌تر کنید یا دوباره تلاش کنید تا به‌صورت خودکار فشرده شود.' },
        { status: 413 },
      );
    }

    const extension = MIME_EXTENSIONS[file.type];
    if (!extension) {
      return NextResponse.json({ error: 'فرمت مجاز: JPG، PNG، WebP، AVIF، GIF، PDF، MP4 یا WebM.' }, { status: 415 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > MAX_BYTES) {
      return NextResponse.json(
        { error: 'حجم فایل بیش از ۴ مگابایت است. تصویر را کوچک‌تر کنید یا دوباره تلاش کنید تا به‌صورت خودکار فشرده شود.' },
        { status: 413 },
      );
    }
    if (!hasValidSignature(file.type, bytes)) return NextResponse.json({ error: 'محتوای فایل با فرمت اعلام‌شده مطابقت ندارد.' }, { status: 415 });

    const filename = `${randomUUID()}.${extension}`;

    // The panel runs on its own domain, while the public website renders these
    // media URLs inside articles and product cards. Persist an absolute URL so
    // browsers load the file from the panel's /api/media endpoint instead of
    // requesting it from the public site and getting a 404.
    const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    const forwardedProto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');
    const origin = request.nextUrl.origin || (forwardedHost ? `${forwardedProto}://${forwardedHost}` : '');
    const publicOrigin = (process.env.CMS_PUBLIC_URL || process.env.ADMIN_PUBLIC_URL)?.replace(/\/$/, '') || origin;

    // Store bytes in Postgres: serverless filesystems are read-only/ephemeral.
    const media = await prisma.media.create({
      data: {
        type: file.type.startsWith('video/') ? 'VIDEO' : file.type === 'application/pdf' ? 'DOCUMENT' : 'IMAGE',
        storageProvider: 'database',
        storageKey: filename,
        publicUrl: `${publicOrigin}${BASE_PATH}/api/media/${filename}`,
        originalName: file.name.slice(0, 255),
        mimeType: file.type,
        fileSize: BigInt(bytes.length),
        uploadedById: admin.id,
        blob: { create: { data: new Uint8Array(bytes) } },
      },
      select: { id: true, publicUrl: true, originalName: true, mimeType: true, fileSize: true },
    });

    return NextResponse.json({ media: { ...media, fileSize: String(media.fileSize ?? bytes.length) } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'UNAUTHORIZED') return NextResponse.json({ error: 'برای ادامه وارد شوید.' }, { status: 401 });
    console.error('[admin/upload] failed:', error);
    return NextResponse.json({ error: 'بارگذاری فایل انجام نشد.' }, { status: 500 });
  }
}
