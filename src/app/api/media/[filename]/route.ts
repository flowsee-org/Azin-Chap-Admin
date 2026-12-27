import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '@/lib/prisma';
import { corsHeaders, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';

const CONTENT_TYPE_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
};

function mediaResponse(request: NextRequest, bytes: Uint8Array, contentType: string) {
  const body = new Uint8Array(bytes.byteLength);
  body.set(bytes);
  return new NextResponse(body, {
    headers: {
      ...corsHeaders(request),
      'Content-Type': contentType,
      'Content-Length': String(body.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  if (!filename || filename !== path.basename(filename) || filename.includes('..')) {
    return NextResponse.json({ error: 'دسترسی نامعتبر است.' }, { status: 403 });
  }

  // New uploads are stored directly in Postgres (works on read-only serverless hosts).
  try {
    const media = await prisma.media.findUnique({
      where: { storageProvider_storageKey: { storageProvider: 'database', storageKey: filename } },
      select: { mimeType: true, publicUrl: true, blob: { select: { data: true } } },
    });
    if (media?.blob?.data) {
      const ext = path.extname(filename).toLowerCase();
      return mediaResponse(
        request,
        new Uint8Array(media.blob.data),
        media.mimeType || CONTENT_TYPE_MAP[ext] || 'application/octet-stream',
      );
    }
  } catch (error) {
    console.error('[media] database lookup failed, trying local files:', error);
  }

  // Legacy uploads stored under public/uploads or UPLOAD_DIR keep working.
  const directories = Array.from(new Set([
    process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : '',
    path.resolve(process.cwd(), 'public', 'uploads'),
    path.resolve('/tmp/uploads'),
  ].filter(Boolean)));

  try {
    let fileBuffer: Buffer | null = null;
    for (const directory of directories) {
      const filePath = path.join(directory, filename);
      if (!filePath.startsWith(directory)) continue;
      try {
        fileBuffer = await readFile(filePath);
        break;
      } catch {
        // Try the next storage directory.
      }
    }
    if (!fileBuffer) {
      return NextResponse.json({ error: 'فایل پیدا نشد.' }, { status: 404 });
    }

    const ext = path.extname(filename).toLowerCase();
    return mediaResponse(
      request,
      fileBuffer,
      CONTENT_TYPE_MAP[ext] || 'application/octet-stream',
    );
  } catch {
    return NextResponse.json({ error: 'فایل پیدا نشد.' }, { status: 404 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
