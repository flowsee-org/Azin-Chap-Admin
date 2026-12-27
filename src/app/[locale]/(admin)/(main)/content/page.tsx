import { redirect } from '@/i18n/navigation';

export default function ContentIndexPage() {
  redirect({ href: '/content/global', locale: 'fa' });
}
