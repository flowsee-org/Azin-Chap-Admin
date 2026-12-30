'use client';

import { useMemo, useState } from 'react';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { PageHeader, SearchInput } from '@/components/admin/AdminKit';
import { faNumber } from '@/lib/admin-format';
import { sectionIcon } from '@/lib/section-icons';
import { CONTENT_PAGES, getSectionsForPage } from '@/lib/sections-registry';

/** Everyday words a non-technical admin might type instead of page titles. */
const PAGE_KEYWORDS: Record<string, string> = {
  global: 'لوگو نام برند دکمه استعلام قیمت سربرگ هدر فوتر تلفن شماره واتساپ ایمیل نقشه تماس',
  home: 'بنر عنوان اصلی صفحه اول اسلاید تصویر بزرگ',
  about: 'داستان شرکت آمار ماموریت چشم انداز ارزش ها کارخانه معرفی',
  products: 'کاتالوگ پاکت رول فهرست محصولات عنوان صفحه محصولات',
  portfolio: 'نمونه کار پروژه کارفرما تصویر پروژه ها',
  blog: 'مقاله اخبار وبلاگ جستجو نوشته ها',
  certifications: 'گواهینامه استاندارد مدرک ممیزی دستاورد تقدیر',
  capabilities: 'خدمات توانمندی تصویر صفحه خدمات دستگاه خط تولید',
  contact: 'تماس آدرس ایمیل تلفن شماره فرم تماس پشتیبانی ساعت کاری',
};

function normalize(value: string): string {
  return value
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/‌/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * «محتوای سایت» landing: pick what to change first, edit later.
 * Plain-language cards + search keep a non-technical admin from landing
 * straight inside an unfamiliar form.
 */
export default function ContentIndexPage() {
  const [query, setQuery] = useState('');

  const pages = useMemo(() => {
    const needle = normalize(query);
    return CONTENT_PAGES.map((page) => {
      const sections = getSectionsForPage(page.page);
      const Icon = sectionIcon(sections[0]?.icon);
      const haystack = normalize(
        [
          page.titleFa,
          page.descriptionFa,
          PAGE_KEYWORDS[page.page] || '',
          ...sections.map((section) => `${section.labelFa} ${section.descriptionFa}`),
        ].join(' '),
      );
      return { page, sections, Icon, matches: !needle || haystack.includes(needle) };
    }).filter((entry) => entry.matches);
  }, [query]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="محتوای سایت"
        description="می‌خواهید کدام بخش سایت را تغییر دهید؟ روی آن بزنید، متن را عوض کنید و «ذخیره تغییرات» را بزنید."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3 text-xs leading-6 text-gray-500 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-white/3 dark:text-gray-400">
        <p>تغییرات تا وقتی «ذخیره تغییرات» را نزنید در سایت دیده نمی‌شوند؛ پس با خیال راحت امتحان کنید.</p>
        <p className="shrink-0">نسخه قبلی همیشه در «تاریخچه نسخه‌ها» می‌ماند و قابل برگشت است.</p>
      </div>

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="دنبال چه چیزی می‌گردید؟ مثلاً: لوگو، آدرس تماس، تصویر صفحه اصلی…"
        className="sm:max-w-md"
      />

      {pages.length === 0 ? (
        <Card className="p-5">
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-gray-100 text-gray-400 dark:bg-white/5">
              <SearchX className="size-6" />
            </span>
            <div>
              <p className="font-medium text-gray-700 dark:text-gray-200">چیزی پیدا نشد.</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                کلمه دیگری را امتحان کنید؛ مثلاً «لوگو» یا «تماس».
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setQuery('')}>
              پاک کردن جست‌وجو
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {pages.map(({ page, sections, Icon }) => (
            <Link key={page.page} href={page.path} className="group block">
              <Card className="flex h-full flex-col gap-3 p-5 transition group-hover:border-brand-300 group-hover:shadow-theme-md dark:group-hover:border-brand-500/40">
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10 dark:text-brand-400">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-gray-800 dark:text-white/90">{page.titleFa}</h2>
                    <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">{page.descriptionFa}</p>
                  </div>
                </div>

                {sections.length > 1 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {sections.map((section) => (
                      <span
                        key={section.key}
                        className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:bg-white/5 dark:text-gray-300"
                      >
                        {section.labelFa}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-auto flex items-center justify-between pt-1">
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {sections.length > 1
                      ? `${faNumber(sections.length)} بخش برای ویرایش`
                      : 'یک بخش برای ویرایش'}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-semibold text-brand-500 dark:text-brand-400">
                    شروع ویرایش
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
