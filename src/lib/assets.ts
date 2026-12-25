export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

// Media URLs saved while the site was served under /azinchapui keep that prefix in the database.
const LEGACY_BASE_PATH = '/azinchapui';

export function withBasePath(src?: string | null): string {
  if (!src) return '';
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('blob:')
  ) {
    return src;
  }
  let path = src.startsWith('/') ? src : `/${src}`;
  if (BASE_PATH !== LEGACY_BASE_PATH && (path === LEGACY_BASE_PATH || path.startsWith(`${LEGACY_BASE_PATH}/`))) {
    path = path.slice(LEGACY_BASE_PATH.length) || '/';
  }
  if (BASE_PATH && (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`))) return path;
  return `${BASE_PATH}${path}`;
}

const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || 'https://azin-chap-newui.vercel.app').replace(/\/$/, '');

/**
 * Resolve a stored media URL for the admin UI.
 * - Absolute/data/blob URLs are returned as-is.
 * - Uploaded media under /api/media stays on the CMS origin.
 * - Static site assets such as /images/... live in the public website, so
 *   previews point to the configured public site origin instead of the panel
 *   origin (which does not ship the site's image folder).
 */
export function resolveAssetUrl(src?: string | null): string {
  if (!src) return '';
  const value = String(src).trim();
  if (!value) return '';
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  const path = value.startsWith('/') ? value : `/${value}`;
  if (path.startsWith('/api/media/')) return path;
  return `${SITE_ORIGIN}${path}`;
}
