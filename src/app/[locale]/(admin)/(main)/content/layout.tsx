'use client';

import type { ReactNode } from 'react';
import { ContentDirtyProvider } from '@/components/admin/ContentDirtyContext';

/**
 * «محتوای سایت» section shell. Content pages are reachable from the sidebar;
 * pages that contain more than one section render their own section tabs.
 */
export default function ContentLayout({ children }: { children: ReactNode }) {
  return (
    <ContentDirtyProvider>
      <div className="space-y-6">{children}</div>
    </ContentDirtyProvider>
  );
}
