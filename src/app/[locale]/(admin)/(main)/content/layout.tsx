'use client';

import { useState, type MouseEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { CONTENT_PAGES } from '@/lib/sections-registry';
import { ContentDirtyProvider, useContentDirty } from '@/components/admin/ContentDirtyContext';
import { ConfirmDialog } from '@/components/admin/AdminKit';

/**
 * «محتوای سایت» section shell (TailAdmin tabs pattern, as in the services
 * and media pages): one tab per content page. Each tab is a real route, so
 * Next splits the editor code per page and this layout — including the tab
 * bar — stays mounted during soft tab navigation (no refetch/remount).
 */
function ContentTabs() {
  const t = useTranslations('sidebar');
  const pathname = usePathname();
  const router = useRouter();
  const { dirty, setDirty } = useContentDirty();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const segments = pathname?.split('/').filter(Boolean) ?? [];
  const segment = segments[0] === 'content' ? segments[1] : undefined;
  const activePage = CONTENT_PAGES.some((item) => item.page === segment)
    ? (segment as string)
    : CONTENT_PAGES[0].page;

  const navigate = (path: string) => {
    setDirty(false);
    router.push(path);
  };

  return (
    <>
      <Tabs
        value={activePage}
        onValueChange={(value) => {
          const def = CONTENT_PAGES.find((item) => item.page === value);
          if (!def || def.page === activePage) return;
          if (dirty) {
            setPendingPath(def.path);
            return;
          }
          router.push(def.path);
        }}
      >
        <TabsList variant="line" aria-label="صفحات محتوای سایت" className="flex-wrap">
          {CONTENT_PAGES.map((def) => (
            <TabsTrigger
              key={def.page}
              value={def.page}
              render={
                <Link
                  href={def.path}
                  onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                    if (dirty && def.page !== activePage) {
                      event.preventDefault();
                      setPendingPath(def.path);
                    }
                  }}
                />
              }
            >
              {t(`items.${def.navKey}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <ConfirmDialog
        open={Boolean(pendingPath)}
        onOpenChange={(open) => {
          if (!open) setPendingPath(null);
        }}
        title="تغییرات ذخیره‌نشده از دست می‌رود؟"
        description="در صفحه‌ای که الان در آن هستید تغییرات ذخیره‌نشده دارید. با رفتن به صفحه دیگر، این تغییرات از بین می‌روند."
        confirmLabel="ادامه و ترک تغییرات"
        onConfirm={() => {
          if (!pendingPath) return;
          const path = pendingPath;
          setPendingPath(null);
          navigate(path);
        }}
      />
    </>
  );
}

export default function ContentLayout({ children }: { children: ReactNode }) {
  return (
    <ContentDirtyProvider>
      <div className="space-y-6">
        <ContentTabs />
        {children}
      </div>
    </ContentDirtyProvider>
  );
}
