import { redirect } from '@/i18n/navigation';
import { contentDefaultPath } from '@/lib/sections-registry';

/** Legacy key/value content editor; content now lives under /content/[page]/[section]. */
export default function LegacySiteContentPage() {
  redirect({ href: contentDefaultPath(), locale: 'fa' });
}
