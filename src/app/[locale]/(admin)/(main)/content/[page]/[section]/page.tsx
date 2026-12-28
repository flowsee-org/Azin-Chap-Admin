import { notFound } from 'next/navigation';
import { redirect } from '@/i18n/navigation';
import { ContentPageEditor } from '@/components/admin/ContentPageEditor';
import { getSectionDef } from '@/lib/sections-registry';

export default async function ContentSectionPage({
  params,
}: {
  params: Promise<{ page: string; section: string }>;
}) {
  const { page, section } = await params;
  // Legacy link: the home products section used to live under /content/products/categories.
  if (page === 'products' && section === 'categories') {
    redirect({ href: '/content/home/products', locale: 'fa' });
  }
  if (!getSectionDef(page, section)) notFound();
  return <ContentPageEditor page={page} slug={section} />;
}
