import { redirect } from '@/i18n/navigation';
import { contentDefaultPath } from '@/lib/sections-registry';

export default function ContentIndexPage() {
  redirect({ href: contentDefaultPath(), locale: 'fa' });
}
