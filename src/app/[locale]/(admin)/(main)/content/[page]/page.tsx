import { notFound } from 'next/navigation';
import { redirect } from '@/i18n/navigation';
import {
  contentSectionPath,
  getContentPage,
  getFirstSectionForPage,
} from '@/lib/sections-registry';

export default async function ContentPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!getContentPage(page)) notFound();
  const firstSection = getFirstSectionForPage(page);
  if (!firstSection) notFound();
  redirect({ href: contentSectionPath(page, firstSection.slug), locale: 'fa' });
}
