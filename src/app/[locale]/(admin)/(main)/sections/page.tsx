import { redirect } from '@/i18n/navigation';

export default function SectionsPage() {
  redirect({ href: '/content/global', locale: 'fa' });
}
