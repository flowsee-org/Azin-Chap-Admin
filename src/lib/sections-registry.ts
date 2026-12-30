/**
 * Registry of every editable content section on the public website.
 * Each section stores a root-level override fragment for the website's
 * SiteData dictionary (fa + en) so the website can merge it with zero
 * design changes. `siteDataKeys` is used by the seed script to pick the
 * initial content from the website's verified `siteData.ts`.
 *
 * Only sections that the public website actually consumes are listed here;
 * each section gets its own tab + route under /content/[page]/[slug].
 */
export type SectionDef = {
  key: string;
  page: string;
  slug: string;
  groupFa: string;
  groupEn: string;
  labelFa: string;
  labelEn: string;
  descriptionFa: string;
  descriptionEn: string;
  icon: string;
  sortOrder: number;
  siteDataKeys: string[];
};

export const SECTION_DEFS: SectionDef[] = [
  {
    key: 'brand.global',
    page: 'global',
    slug: 'brand',
    groupFa: 'برند و تنظیمات کلی',
    groupEn: 'Brand & global settings',
    labelFa: 'اطلاعات برند و اطلاعات تماس',
    labelEn: 'Brand & contact info',
    descriptionFa: 'نام برند، لوگو، ایمیل، شماره‌های تماس، واتساپ و موقعیت نقشه.',
    descriptionEn: 'Brand name, logo, contact email, phone numbers, WhatsApp and map location.',
    icon: 'ShieldCheck',
    sortOrder: 10,
    siteDataKeys: ['brandName', 'brandLogo', 'quoteCta', 'quoteCtaLink', 'buttonLinks', 'langSwitchLabel'],
  },
  {
    key: 'home.hero',
    page: 'home',
    slug: 'hero',
    groupFa: 'صفحه اصلی',
    groupEn: 'Home page',
    labelFa: 'بنر بالای صفحه اصلی',
    labelEn: 'Home hero section',
    descriptionFa: 'عنوان، متن، تصاویر و دکمه‌هایی که در بالای صفحه اصلی دیده می‌شوند.',
    descriptionEn: 'Headline, subtitle, slide images, buttons and key metrics.',
    icon: 'Sparkles',
    sortOrder: 100,
    siteDataKeys: ['hero'],
  },
  {
    key: 'home.services',
    page: 'home',
    slug: 'services',
    groupFa: 'صفحه اصلی',
    groupEn: 'Home page',
    labelFa: 'بخش خدمات صفحه اصلی',
    labelEn: 'Home services section',
    descriptionFa: 'عنوان و زیرعنوان بخش خدمات در صفحه اصلی. خود خدمات از منوی «خدمات» مدیریت می‌شوند.',
    descriptionEn: 'Section heading. Service cards themselves are managed under Services.',
    icon: 'Layers',
    sortOrder: 110,
    siteDataKeys: ['services'],
  },
  {
    key: 'home.timeline',
    page: 'home',
    slug: 'timeline',
    groupFa: 'صفحه اصلی',
    groupEn: 'Home page',
    labelFa: 'مراحل همکاری',
    labelEn: 'Cooperation steps',
    descriptionFa: 'عنوان و مراحل فرآیند سفارش تا تحویل که در صفحه اصلی و صفحه درباره ما نمایش داده می‌شود.',
    descriptionEn: 'Heading and steps from order to delivery.',
    icon: 'GitBranch',
    sortOrder: 120,
    siteDataKeys: ['timeline'],
  },
  {
    key: 'about.page',
    page: 'about',
    slug: 'page',
    groupFa: 'درباره ما',
    groupEn: 'About page',
    labelFa: 'محتوای صفحه درباره ما',
    labelEn: 'About page content',
    descriptionFa: 'داستان شرکت، تصاویر، آمار، مأموریت و ارزش‌های شرکت.',
    descriptionEn: 'Company story, gallery, stats, mission/vision and values.',
    icon: 'Building2',
    sortOrder: 200,
    siteDataKeys: ['about'],
  },
  {
    key: 'home.why-us',
    page: 'about',
    slug: 'why-us',
    groupFa: 'درباره ما',
    groupEn: 'About page',
    labelFa: 'مزیت‌های رقابتی',
    labelEn: 'Competitive advantages',
    descriptionFa: 'عنوان و مزیت‌هایی که در صفحه درباره ما نمایش داده می‌شوند.',
    descriptionEn: 'Six key advantages and intro copy shown on the About page.',
    icon: 'BadgeCheck',
    sortOrder: 210,
    siteDataKeys: ['whyUs'],
  },
  {
    key: 'products.taxonomy',
    page: 'home',
    slug: 'products',
    groupFa: 'صفحه اصلی',
    groupEn: 'Home page',
    labelFa: 'بخش محصولات صفحه اصلی',
    labelEn: 'Home products section',
    descriptionFa: 'عنوان، زیرعنوان و برچسب «همه محصولات» در صفحه اصلی. خود محصولات از منوی «محصولات» مدیریت می‌شوند.',
    descriptionEn: 'Heading and labels of the products section on the home page. Products themselves are managed under Products.',
    icon: 'Boxes',
    sortOrder: 115,
    siteDataKeys: ['categories'],
  },
  {
    key: 'products.fallback',
    page: 'products',
    slug: 'fallback',
    groupFa: 'محصولات',
    groupEn: 'Products',
    labelFa: 'متن‌های صفحه محصولات',
    labelEn: 'Product page copy',
    descriptionFa: 'عنوان، تصویر و برچسب‌های صفحه محصولات. محصولات از منوی «محصولات» مدیریت می‌شوند.',
    descriptionEn: 'Heading, hero image and labels of the products page. Products themselves are managed under Products.',
    icon: 'PackageOpen',
    sortOrder: 310,
    siteDataKeys: ['products'],
  },
  {
    key: 'portfolio.page',
    page: 'portfolio',
    slug: 'page',
    groupFa: 'نمونه‌کارها',
    groupEn: 'Portfolio',
    labelFa: 'متن‌های صفحه نمونه‌کارها',
    labelEn: 'Portfolio page copy',
    descriptionFa: 'تصویر بالای صفحه و برچسب‌های اطلاعات پروژه. پروژه‌ها از منوی «نمونه‌کارها» مدیریت می‌شوند.',
    descriptionEn: 'Hero image and project detail labels. Projects are managed under Portfolio.',
    icon: 'Briefcase',
    sortOrder: 400,
    siteDataKeys: ['projects'],
  },
  {
    key: 'blog.page',
    page: 'blog',
    slug: 'page',
    groupFa: 'مقالات',
    groupEn: 'Articles',
    labelFa: 'متن‌های صفحه مقالات',
    labelEn: 'Articles page copy',
    descriptionFa: 'عنوان، زیرعنوان، متن جست‌وجو و برچسب‌های صفحه مقالات.',
    descriptionEn: 'Heading, subtitle, search placeholder and labels.',
    icon: 'Newspaper',
    sortOrder: 500,
    siteDataKeys: ['blog'],
  },
  {
    key: 'certifications.page',
    page: 'certifications',
    slug: 'page',
    groupFa: 'گواهینامه‌ها',
    groupEn: 'Certifications',
    labelFa: 'محتوای صفحه گواهینامه‌ها',
    labelEn: 'Certifications page content',
    descriptionFa: 'عنوان صفحه، ممیزی‌ها و دستاوردها. خود گواهینامه‌ها از منوی «گواهینامه‌ها» مدیریت می‌شوند.',
    descriptionEn: 'Page heading, audits and milestones. Certificates themselves are managed under Certifications.',
    icon: 'Award',
    sortOrder: 600,
    siteDataKeys: ['certificates'],
  },
  {
    key: 'capabilities.page',
    page: 'capabilities',
    slug: 'page',
    groupFa: 'خدمات',
    groupEn: 'Services',
    labelFa: 'تصویر صفحه خدمات',
    labelEn: 'Services page image',
    descriptionFa: 'تصویر بالای صفحه خدمات. خود خدمات و دستگاه‌ها از منوهای مربوط به خودشان مدیریت می‌شوند.',
    descriptionEn: 'Hero image of the services page. Services and machines are managed in their own menus.',
    icon: 'Factory',
    sortOrder: 700,
    siteDataKeys: ['capabilities'],
  },
  {
    key: 'contact.page',
    page: 'contact',
    slug: 'page',
    groupFa: 'تماس و پشتیبانی',
    groupEn: 'Contact & support',
    labelFa: 'محتوای صفحه تماس با ما',
    labelEn: 'Contact page content',
    descriptionFa: 'عنوان، آدرس، ساعت کاری، برچسب‌های فرم و پیام‌های خطا.',
    descriptionEn: 'Heading, displayed contact info, form labels and error messages.',
    icon: 'Mail',
    sortOrder: 800,
    siteDataKeys: ['contact'],
  },
];

export const SECTION_DEF_MAP: Record<string, SectionDef> = Object.fromEntries(
  SECTION_DEFS.map((def) => [def.key, def]),
);

function firstSectionPath(page: string): string {
  const first = SECTION_DEFS.find((item) => item.page === page);
  return first ? contentSectionPath(page, first.slug) : `/content/${page}`;
}

export type ContentPageDef = {
  page: string;
  path: string;
  navKey: string;
  titleFa: string;
  descriptionFa: string;
};

export const CONTENT_PAGES: ContentPageDef[] = [
  {
    page: 'global',
    path: firstSectionPath('global'),
    navKey: 'contentGlobal',
    titleFa: 'برند و تنظیمات کلی سایت',
    descriptionFa: 'نام برند، لوگو، ایمیل، شماره‌های تماس، واتساپ و موقعیت نقشه را ویرایش کنید.',
  },
  {
    page: 'home',
    path: firstSectionPath('home'),
    navKey: 'contentHome',
    titleFa: 'محتوای صفحه اصلی',
    descriptionFa: 'بنر بالای صفحه، بخش خدمات، بخش محصولات و مراحل همکاری صفحه اصلی.',
  },
  {
    page: 'about',
    path: firstSectionPath('about'),
    navKey: 'contentAbout',
    titleFa: 'محتوای صفحه درباره ما',
    descriptionFa: 'داستان شرکت، تصاویر، آمار، مأموریت و مزیت‌های رقابتی.',
  },
  {
    page: 'products',
    path: firstSectionPath('products'),
    navKey: 'contentProducts',
    titleFa: 'محتوای صفحه محصولات',
    descriptionFa: 'عنوان، تصویر و برچسب‌های صفحه محصولات. خود محصولات از منوی «محصولات» مدیریت می‌شوند.',
  },
  {
    page: 'portfolio',
    path: firstSectionPath('portfolio'),
    navKey: 'contentPortfolio',
    titleFa: 'محتوای صفحه نمونه‌کارها',
    descriptionFa: 'تصویر بالای صفحه و برچسب‌های اطلاعات پروژه. خود نمونه‌کارها از منوی «نمونه‌کارها» مدیریت می‌شوند.',
  },
  {
    page: 'blog',
    path: firstSectionPath('blog'),
    navKey: 'contentBlog',
    titleFa: 'محتوای صفحه مقالات',
    descriptionFa: 'عنوان، زیرعنوان، متن جست‌وجو و برچسب‌های صفحه مقالات.',
  },
  {
    page: 'certifications',
    path: firstSectionPath('certifications'),
    navKey: 'contentCertifications',
    titleFa: 'محتوای صفحه گواهینامه‌ها',
    descriptionFa: 'عنوان صفحه، ممیزی‌ها و دستاوردها. خود گواهینامه‌ها از منوی «گواهینامه‌ها» مدیریت می‌شوند.',
  },
  {
    page: 'capabilities',
    path: firstSectionPath('capabilities'),
    navKey: 'contentCapabilities',
    titleFa: 'محتوای صفحه خدمات',
    descriptionFa: 'تصویر بالای صفحه خدمات.',
  },
  {
    page: 'contact',
    path: firstSectionPath('contact'),
    navKey: 'contentContact',
    titleFa: 'محتوای تماس و پشتیبانی',
    descriptionFa: 'متن‌ها و برچسب‌های صفحه تماس با ما.',
  },
];

export function getContentPage(page: string): ContentPageDef | null {
  return CONTENT_PAGES.find((item) => item.page === page) || null;
}

export function getSectionsForPage(page: string): SectionDef[] {
  return SECTION_DEFS.filter((def) => def.page === page).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getSectionDef(page: string, slug: string): SectionDef | null {
  return SECTION_DEFS.find((def) => def.page === page && def.slug === slug) || null;
}

export function getFirstSectionForPage(page: string): SectionDef | null {
  return getSectionsForPage(page)[0] || null;
}

export function contentSectionPath(page: string, slug: string): string {
  return `/content/${page}/${slug}`;
}

export function contentDefaultPath(): string {
  const firstPage = CONTENT_PAGES[0];
  const firstSection = firstPage ? getFirstSectionForPage(firstPage.page) : null;
  return firstPage && firstSection
    ? contentSectionPath(firstPage.page, firstSection.slug)
    : '/content';
}
