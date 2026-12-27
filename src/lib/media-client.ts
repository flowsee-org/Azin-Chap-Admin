import { BASE_PATH } from '@/lib/assets';

/** Matches the server-side cap (Vercel request bodies are limited to ~4.5 MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Prefer compressing images larger than this. */
export const TARGET_IMAGE_BYTES = 2 * 1024 * 1024;
/** Longest edge kept when resizing uploaded images. */
export const MAX_IMAGE_DIMENSION = 2400;

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif';
export const MEDIA_ACCEPT = `${IMAGE_ACCEPT},application/pdf,video/mp4,video/webm`;
export const IMAGE_HINT = 'JPG، PNG، WebP، AVIF یا GIF — تصاویر بزرگ به‌صورت خودکار فشرده می‌شوند';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'application/pdf',
  'video/mp4',
  'video/webm',
]);

const COMPRESSIBLE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

export type UploadedMedia = {
  id: string;
  publicUrl: string;
  originalName?: string;
  mimeType?: string;
  fileSize?: string | number;
};

export type UploadStage = 'preparing' | 'uploading';

export type UploadOptions = {
  onStage?: (stage: UploadStage) => void;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      let bitmap: ImageBitmap;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch {
        bitmap = await createImageBitmap(file);
      }
      return { source: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close() };
    } catch {
      // Fall back to an <img> element below (e.g. older Safari / unsupported codec).
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('decode failed'));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('خواندن تصویر ممکن نشد. فایل تصویر سالم است؟');
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function validateFile(file: File) {
  if (!file.size) throw new Error('فایل انتخاب‌شده خالی است.');
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('فرمت فایل مجاز نیست. فرمت‌های مجاز: JPG، PNG، WebP، AVIF، GIF، PDF، MP4 و WebM.');
  }
}

async function prepareUploadFile(file: File): Promise<File> {
  validateFile(file);

  if (!COMPRESSIBLE_TYPES.has(file.type)) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('حجم فایل بیش از ۴ مگابایت است. لطفاً فایل کوچک‌تری انتخاب کنید.');
    }
    return file;
  }

  let decoded: DecodedImage | null = null;
  try {
    decoded = await decodeImage(file);
  } catch {
    decoded = null;
  }

  if (!decoded) {
    if (file.size <= MAX_UPLOAD_BYTES) return file;
    throw new Error('خواندن تصویر ممکن نشد. تصویر را دوباره ذخیره کنید یا نسخه کوچک‌تری انتخاب کنید.');
  }

  try {
    const { source, width: originalWidth, height: originalHeight } = decoded;
    if (!originalWidth || !originalHeight) {
      if (file.size <= MAX_UPLOAD_BYTES) return file;
      throw new Error('ابعاد تصویر نامعتبر است.');
    }

    const withinBytes = file.size <= TARGET_IMAGE_BYTES;
    const withinDimensions = Math.max(originalWidth, originalHeight) <= MAX_IMAGE_DIMENSION;
    if (withinBytes && withinDimensions) return file;

    const attempts = [
      { maxDimension: MAX_IMAGE_DIMENSION, quality: 0.86 },
      { maxDimension: MAX_IMAGE_DIMENSION, quality: 0.74 },
      { maxDimension: 2000, quality: 0.72 },
      { maxDimension: 1600, quality: 0.68 },
      { maxDimension: 1280, quality: 0.64 },
    ];

    let best: Blob | null = null;
    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDimension / Math.max(originalWidth, originalHeight));
      const width = Math.max(1, Math.round(originalWidth * scale));
      const height = Math.max(1, Math.round(originalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) break;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      // Keep transparency for WebP. JPEG has no alpha channel, so flatten onto
      // white only when the browser falls back to JPEG.
      context.clearRect(0, 0, width, height);
      context.drawImage(source, 0, 0, width, height);

      let blob = await canvasToBlob(canvas, 'image/webp', attempt.quality);
      if (!blob || blob.type !== 'image/webp') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.drawImage(source, 0, 0, width, height);
        blob = await canvasToBlob(canvas, 'image/jpeg', attempt.quality);
      }
      if (!blob) continue;
      if (!best || blob.size < best.size) best = blob;
      if (blob.size <= TARGET_IMAGE_BYTES) break;
    }

    if (!best) {
      if (file.size <= MAX_UPLOAD_BYTES) return file;
      throw new Error('فشرده‌سازی تصویر در این مرورگر ممکن نشد. تصویر کوچک‌تری انتخاب کنید.');
    }

    // Never degrade quality when the original already fits comfortably.
    if (best.size >= file.size && file.size <= MAX_UPLOAD_BYTES) return file;
    if (best.size > MAX_UPLOAD_BYTES) {
      throw new Error('حجم تصویر پس از فشرده‌سازی هنوز بیش از ۴ مگابایت است. تصویر کوچک‌تری انتخاب کنید.');
    }

    const extension = best.type === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([best], `${baseName}.${extension}`, {
      type: best.type || 'image/jpeg',
      lastModified: Date.now(),
    });
  } finally {
    decoded.cleanup();
  }
}

function messageForStatus(status: number, serverError?: string) {
  if (serverError) return serverError;
  if (status === 401) return 'نشست شما منقضی شده است. دوباره وارد شوید.';
  if (status === 413) return 'حجم فایل بیشتر از حد مجاز (۴ مگابایت) است.';
  if (status === 415) return 'فرمت فایل مجاز نیست.';
  if (status >= 500) return 'خطای سرور در بارگذاری فایل. لطفاً دوباره تلاش کنید.';
  return 'بارگذاری فایل انجام نشد.';
}

/**
 * Validates, resizes/compresses (for large images) and uploads a file to
 * /api/admin/upload while reporting progress (0-100).
 */
export async function uploadMedia(file: File, options: UploadOptions = {}): Promise<UploadedMedia> {
  const { onStage, onProgress, signal } = options;
  if (signal?.aborted) throw new Error('بارگذاری لغو شد.');

  onStage?.('preparing');
  const prepared = await prepareUploadFile(file);
  if (signal?.aborted) throw new Error('بارگذاری لغو شد.');

  onStage?.('uploading');
  onProgress?.(0);

  return new Promise<UploadedMedia>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_PATH}/api/admin/upload`);
    xhr.timeout = 120000;

    const abortHandler = () => xhr.abort();
    const cleanup = () => signal?.removeEventListener('abort', abortHandler);
    if (signal) signal.addEventListener('abort', abortHandler, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      cleanup();
      let payload: { media?: UploadedMedia; error?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload.media?.id && payload.media?.publicUrl) {
        onProgress?.(100);
        resolve(payload.media);
        return;
      }
      reject(new Error(messageForStatus(xhr.status, payload.error)));
    };
    xhr.onerror = () => {
      cleanup();
      reject(new Error('ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.'));
    };
    xhr.ontimeout = () => {
      cleanup();
      reject(new Error('بارگذاری بیش از حد طول کشید. لطفاً دوباره تلاش کنید.'));
    };
    xhr.onabort = () => {
      cleanup();
      reject(new Error('بارگذاری لغو شد.'));
    };

    const body = new FormData();
    body.append('file', prepared);
    xhr.send(body);
  });
}

export function errorMessage(error: unknown, fallback = 'بارگذاری فایل انجام نشد.') {
  return error instanceof Error && error.message ? error.message : fallback;
}
