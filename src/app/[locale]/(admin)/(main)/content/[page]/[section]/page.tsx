import { notFound } from 'next/navigation';
import { ContentPageEditor } from '@/components/admin/ContentPageEditor';
import { getSectionDef } from '@/lib/sections-registry';

export default async function ContentSectionPage({
  params,
}: {
  params: Promise<{ page: string; section: string }>;
}) {
  const { page, section } = await params;
  if (!getSectionDef(page, section)) notFound();
  return <ContentPageEditor page={page} slug={section} />;
}
