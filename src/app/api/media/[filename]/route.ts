import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { corsHeaders, optionsResponse } from '@/lib/cms-http';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  if (!filename || filename !== path.basename(filename) || filename.includes('..')) {
    return NextResponse.json({ error: 'دسترسی نامعتبر است.' }, { status: 403 });
  }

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
    const contentTypeMap: Record<string, string> = {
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
    const contentType = contentTypeMap[ext] || 'application/octet-stream';

    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        ...corsHeaders(request),
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'فایل پیدا نشد.' }, { status: 404 });
  }
}

export function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}
