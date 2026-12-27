'use client';

import { useState, type MouseEvent } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { ConfirmDialog } from '@/components/admin/AdminKit';
import { useContentDirty } from '@/components/admin/ContentDirtyContext';
import {
  contentSectionPath,
  getContentPage,
  getSectionsForPage,
} from '@/lib/sections-registry';

/**
 * Section tabs for one content page. Each section is a real nested route
 * (/content/[page]/[section]) so the tab bar stays mounted while switching
 * sections and unsaved changes can be guarded before leaving.
 * Pages with a single section render no tab bar, matching the rest of the admin.
 */
export function ContentSectionTabs({ page }: { page: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dirty, setDirty } = useContentDirty();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const pageDef = getContentPage(page);
  const sections = getSectionsForPage(page);
  if (!pageDef || sections.length <= 1) return null;

  const segments = pathname?.split('/').filter(Boolean) ?? [];
  const activeSlug =
    segments[0] === 'content' && segments[1] === page && sections.some((item) => item.slug === segments[2])
      ? segments[2]
      : sections[0].slug;

  const navigate = (path: string) => {
    setDirty(false);
    router.push(path);
  };

  return (
    <>
      <Card className="p-4 sm:p-5">
        <Tabs
          value={activeSlug}
          onValueChange={(value) => {
            const def = sections.find((item) => item.slug === value);
            if (!def || def.slug === activeSlug) return;
            const path = contentSectionPath(page, def.slug);
            if (dirty) {
              setPendingPath(path);
              return;
            }
            router.push(path);
          }}
        >
          <TabsList
            variant="line"
            aria-label={`بخش‌های ${pageDef.titleFa}`}
            className="flex-wrap"
          >
            {sections.map((section) => (
              <TabsTrigger
                key={section.key}
                value={section.slug}
                render={
                  <Link
                    href={contentSectionPath(page, section.slug)}
                    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                      if (dirty && section.slug !== activeSlug) {
                        event.preventDefault();
                        setPendingPath(contentSectionPath(page, section.slug));
                      }
                    }}
                  />
                }
              >
                {section.labelFa}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingPath)}
        onOpenChange={(open) => {
          if (!open) setPendingPath(null);
        }}
        title="تغییرات ذخیره‌نشده از دست می‌رود؟"
        description="در بخش فعلی تغییرات ذخیره‌نشده دارید. با رفتن به بخش دیگر، این تغییرات از بین می‌روند."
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
