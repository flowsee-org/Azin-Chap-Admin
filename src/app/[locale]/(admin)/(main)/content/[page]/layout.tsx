import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ContentSectionTabs } from '@/components/admin/ContentSectionTabs';
import { getContentPage } from '@/lib/sections-registry';

export default async function ContentPageLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!getContentPage(page)) notFound();

  return (
    <div className="space-y-6">
      <ContentSectionTabs page={page} />
      {children}
    </div>
  );
}
