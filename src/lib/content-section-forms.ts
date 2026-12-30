/**
 * Explicit form layout for every editable website content section.
 * Only fields that are actually shown on the public website are exposed here,
 * so a non-technical site admin sees a short, focused form. Stored keys that
 * are hidden (dead copy, technical metadata, fallback catalogs) are preserved
 * when saving because the editor always sends back the full section object.
 */

export type ContentFieldKind =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'image'
  | 'images'
  | 'lines'
  | 'boolean'
  | 'number'
  | 'pairs'
  | 'list';

export type ContentFieldDef = {
  /** Key (or dot path) relative to the current object. */
  name: string;
  label: string;
  kind?: ContentFieldKind;
  dir?: 'ltr' | 'rtl';
  placeholder?: string;
  hint?: string;
  rows?: number;
  full?: boolean;
  /** Fallback shown when the section record has no value for this key yet. */
  defaultValue?: string | number | { fa: string | number; en: string | number };
  /** Labels used by the `pairs` field kind. */
  itemLabel?: string;
  addLabel?: string;
  emptyText?: string;
  /** Sub-fields used by the `list` field kind. */
  fields?: ContentFieldDef[];
};

/** Compact "managed elsewhere" card shown at the top of a form section. */
export type ContentInfoDef = {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
};

export type ContentFormSectionDef = {
  title: string;
  description?: string;
  info?: ContentInfoDef[];
  fields: ContentFieldDef[];
};

export const SECTION_FORM_CONFIGS: Record<string, ContentFormSectionDef[]> = {
  'brand.global': [
    {
      title: 'اطلاعات برند',
      description: 'نام، لوگو و دکمه اصلی که در سراسر سایت (هدر، فوتر و دکمه استعلام) دیده می‌شود.',
      fields: [
        { name: 'brandName', label: 'نام برند' },
        { name: 'brandLogo', label: 'لوگوی برند', kind: 'image', hint: 'PNG یا WebP با پس‌زمینه شفاف' },
      ],
    },
    {
      title: 'اطلاعات تماس و راه‌های ارتباطی',
      description:
        'ایمیل، تلفن‌ها، فاکس، موبایل کارشناسان فروش، واتساپ و موقعیت نقشه که در هدر، فوتر، دکمه‌های شناور، بخش تماس صفحه اصلی و صفحه تماس نمایش داده می‌شوند.',
      fields: [
        {
          name: 'contactInfo.email',
          label: 'ایمیل سایت',
          dir: 'ltr',
          placeholder: 'info@azinchap.ir',
          defaultValue: 'info@azinchap.ir',
        },
        {
          name: 'contactInfo.factoryPhoneLabel',
          label: 'برچسب تلفن کارخانه',
          defaultValue: { fa: 'تلفن کارخانه', en: 'Factory phone' },
        },
        {
          name: 'contactInfo.factoryPhoneDisplay',
          label: 'شماره نمایشی تلفن کارخانه',
          defaultValue: { fa: '۰۲۸-۳۲۸۴۸۱۶۴-۷', en: '+98 28 3284 8164-7' },
        },
        {
          name: 'contactInfo.factoryTel',
          label: 'لینک تماس تلفن کارخانه',
          dir: 'ltr',
          placeholder: 'tel:+982832848164',
          hint: 'برای تماس مستقیم؛ با tel: شروع شود.',
          defaultValue: 'tel:+982832848164',
        },
        {
          name: 'contactInfo.factoryFaxLabel',
          label: 'برچسب فاکس',
          defaultValue: { fa: 'فاکس کارخانه', en: 'Factory fax' },
        },
        {
          name: 'contactInfo.factoryFaxDisplay',
          label: 'شماره نمایشی فاکس',
          defaultValue: { fa: '۰۲۸-۳۲۸۴۸۱۶۷', en: '+98 28 3284 8167' },
        },
        {
          name: 'contactInfo.tehranPhoneLabel',
          label: 'برچسب دفتر تهران',
          defaultValue: { fa: 'دفتر تهران', en: 'Tehran office' },
        },
        {
          name: 'contactInfo.tehranPhoneDisplay',
          label: 'شماره نمایشی دفتر تهران',
          defaultValue: { fa: '۰۲۱-۶۶۰۱۶۹۴۴', en: '+98 21 6601 6944' },
        },
        {
          name: 'contactInfo.tehranTel',
          label: 'لینک تماس دفتر تهران',
          dir: 'ltr',
          placeholder: 'tel:+982166016944',
          hint: 'برای تماس مستقیم؛ با tel: شروع شود.',
          defaultValue: 'tel:+982166016944',
        },
        {
          name: 'contactInfo.salesLabel',
          label: 'برچسب کارشناس فروش',
          defaultValue: { fa: 'کارشناس فروش', en: 'Sales expert' },
        },
        {
          name: 'contactInfo.salesMobile1Display',
          label: 'شماره نمایشی موبایل کارشناس ۱',
          defaultValue: { fa: '۰۹۱۰۷۵۱۳۰۰۴', en: '+98 910 751 3004' },
        },
        {
          name: 'contactInfo.mobileTel1',
          label: 'لینک تماس موبایل کارشناس ۱',
          dir: 'ltr',
          placeholder: 'tel:+989107513004',
          defaultValue: 'tel:+989107513004',
        },
        {
          name: 'contactInfo.salesMobile2Display',
          label: 'شماره نمایشی موبایل کارشناس ۲',
          defaultValue: { fa: '۰۹۱۰۷۵۱۲۰۰۵', en: '+98 910 751 2005' },
        },
        {
          name: 'contactInfo.mobileTel2',
          label: 'لینک تماس موبایل کارشناس ۲',
          dir: 'ltr',
          placeholder: 'tel:+989107512005',
          defaultValue: 'tel:+989107512005',
        },
        {
          name: 'contactInfo.whatsappLabel',
          label: 'برچسب واتساپ',
          defaultValue: { fa: 'واتساپ', en: 'WhatsApp' },
        },
        {
          name: 'contactInfo.whatsappDisplay',
          label: 'شماره نمایشی واتساپ',
          defaultValue: { fa: '۰۹۱۰۷۵۱۳۰۰۴', en: '+98 910 751 3004' },
        },
        {
          name: 'contactInfo.whatsapp',
          label: 'لینک واتساپ',
          dir: 'ltr',
          placeholder: 'https://wa.me/989107513004',
          defaultValue: 'https://wa.me/989107513004',
        },
        {
          name: 'contactInfo.mapTitle',
          label: 'عنوان موقعیت روی نقشه',
          full: true,
          defaultValue: {
            fa: 'موقعیت کارخانه: شهرک صنعتی کاسپین ۱، میدان دهخدا، خیابان نهم',
            en: 'Factory location: Caspian Industrial City 1, Dehkhoda Sq., 9th St., Qazvin',
          },
        },
        {
          name: 'contactInfo.mapLatitude',
          label: 'عرض جغرافیایی کارخانه',
          kind: 'number',
          dir: 'ltr',
          hint: 'مثلاً 36.1942247 — با تغییر آن، نقشه و لینک‌های گوگل‌مپ، بلد و نشان به‌روز می‌شوند.',
          defaultValue: 36.1942247,
        },
        {
          name: 'contactInfo.mapLongitude',
          label: 'طول جغرافیایی کارخانه',
          kind: 'number',
          dir: 'ltr',
          hint: 'مثلاً 50.2802217',
          defaultValue: 50.2802217,
        },
      ],
      info: [
        {
          title: 'آدرس کارخانه و ساعات پاسخگویی',
          description: 'آدرس و ساعت کاری در بخش «محتوای تماس و پشتیبانی» ویرایش می‌شوند.',
          href: '/content/contact/page',
          linkLabel: 'رفتن به محتوای تماس',
        },
      ],
    },
  ],

  'home.hero': [
    {
      title: 'بخش اصلی صفحه اصلی',
      description: 'عنوان، تصویر، متن و دکمه‌هایی که در بالای صفحه اصلی دیده می‌شود.',
      fields: [
        { name: 'hero.title', label: 'عنوان اصلی', kind: 'textarea', rows: 2 },
        { name: 'hero.subtitle', label: 'زیرعنوان', kind: 'richtext' },
        { name: 'hero.image', label: 'تصویر اصلی', kind: 'image' },
        { name: 'hero.images', label: 'تصاویر دیگر اسلاید', kind: 'images' },
      ],
    },
  ],

  'home.services': [
    {
      title: 'عنوان بخش خدمات',
      description: 'این عنوان‌ها در صفحه اصلی و صفحه خدمات نمایش داده می‌شوند.',
      info: [
        {
          title: 'کارت‌های خدمات در منوی «خدمات» مدیریت می‌شوند',
          description: 'تصویر، توضیح و مشخصات فنی هر خدمت را از منوی خدمات ویرایش کنید؛ نیازی به تکرار آن‌ها اینجا نیست.',
          href: '/services',
          linkLabel: 'مدیریت خدمات',
        },
      ],
      fields: [
        { name: 'services.title', label: 'عنوان بخش' },
        { name: 'services.subtitle', label: 'زیرعنوان بخش', kind: 'richtext' },
      ],
    },
  ],

  'home.timeline': [
    {
      title: 'مراحل همکاری',
      description: 'عنوان و مراحل فرآیند سفارش تا تحویل که در صفحه اصلی و صفحه درباره ما نمایش داده می‌شود.',
      fields: [
        { name: 'timeline.title', label: 'عنوان بخش' },
        { name: 'timeline.subtitle', label: 'زیرعنوان بخش', kind: 'richtext' },
        {
          name: 'timeline.steps',
          label: 'مراحل کار',
          kind: 'list',
          itemLabel: 'مرحله',
          addLabel: 'افزودن مرحله',
          emptyText: 'هنوز مرحله‌ای اضافه نشده است.',
          fields: [
            { name: 'step', label: 'شماره مرحله', placeholder: 'مثلاً ۰۱' },
            { name: 'duration', label: 'مدت زمان / برچسب' },
            { name: 'title', label: 'عنوان مرحله', full: true },
            { name: 'description', label: 'توضیح', kind: 'richtext' },
          ],
        },
      ],
    },
  ],

  'home.why-us': [
    {
      title: 'مزیت‌های رقابتی (چرا ما)',
      description: 'عنوان و مزیت‌هایی که در صفحه درباره ما نمایش داده می‌شود.',
      fields: [
        { name: 'whyUs.title', label: 'عنوان بخش' },
        { name: 'whyUs.subtitle', label: 'زیرعنوان بخش', kind: 'richtext' },
        {
          name: 'whyUs.items',
          label: 'مزیت‌ها',
          kind: 'list',
          itemLabel: 'مزیت',
          addLabel: 'افزودن مزیت',
          emptyText: 'هنوز مزیتی اضافه نشده است.',
          fields: [
            { name: 'num', label: 'شماره' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'description', label: 'توضیح', kind: 'richtext' },
          ],
        },
      ],
    },
  ],

  'about.page': [
    {
      title: 'هدر صفحه درباره ما',
      description: 'عنوان، زیرعنوان و تصاویر بالای صفحه درباره ما.',
      fields: [
        { name: 'about.title', label: 'عنوان صفحه' },
        { name: 'about.subtitle', label: 'زیرعنوان صفحه', kind: 'richtext' },
        { name: 'about.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'about.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
        { name: 'about.facilityImage', label: 'تصویر کارخانه کنار داستان شرکت', kind: 'image' },
      ],
    },
    {
      title: 'داستان شرکت',
      description: 'عنوان و پاراگراف‌های پیشینه و افتخارات شرکت.',
      fields: [
        { name: 'about.storyTitle', label: 'عنوان بخش داستان' },
        {
          name: 'about.storyParagraphs',
          label: 'پاراگراف‌های داستان',
          kind: 'lines',
          hint: 'هر پاراگراف در یک ویرایشگر جدا نوشته می‌شود.',
        },
      ],
    },
    {
      title: 'آمار در یک نگاه',
      description: 'آمار کوتاهی که زیر داستان شرکت نمایش داده می‌شود.',
      fields: [
        {
          name: 'about.stats',
          label: 'آمار',
          kind: 'list',
          itemLabel: 'آمار',
          addLabel: 'افزودن آمار',
          emptyText: 'هنوز آماری اضافه نشده است.',
          fields: [
            { name: 'value', label: 'مقدار', placeholder: 'مثلاً ۱۰۵۰ mm' },
            { name: 'label', label: 'عنوان آمار', full: true },
          ],
        },
      ],
    },
    {
      title: 'ماموریت و چشم‌انداز',
      description: 'کارت‌هایی که ماموریت و چشم‌انداز سازمانی را معرفی می‌کنند.',
      fields: [
        { name: 'about.missionTitle', label: 'عنوان بخش' },
        {
          name: 'about.missionCards',
          label: 'کارت‌های ماموریت و چشم‌انداز',
          kind: 'list',
          itemLabel: 'کارت',
          addLabel: 'افزودن کارت',
          emptyText: 'هنوز کارتی اضافه نشده است.',
          fields: [
            { name: 'title', label: 'عنوان', full: true },
            { name: 'description', label: 'توضیح', kind: 'richtext' },
          ],
        },
      ],
    },
    {
      title: 'ارزش‌های سازمانی',
      description: 'اصول حرفه‌ای شرکت در همکاری با برندها.',
      fields: [
        { name: 'about.valuesTitle', label: 'عنوان بخش ارزش‌ها' },
        {
          name: 'about.values',
          label: 'ارزش‌ها',
          kind: 'list',
          itemLabel: 'ارزش',
          addLabel: 'افزودن ارزش',
          emptyText: 'هنوز ارزشی اضافه نشده است.',
          fields: [
            { name: 'num', label: 'شماره' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'description', label: 'توضیح', kind: 'richtext' },
          ],
        },
      ],
    },
    {
      title: 'گالری تصاویر',
      description: 'تصاویر و توضیح کارت‌های گالری کارخانه.',
      fields: [
        {
          name: 'about.gallery',
          label: 'تصاویر گالری',
          kind: 'list',
          itemLabel: 'تصویر',
          addLabel: 'افزودن تصویر',
          emptyText: 'هنوز تصویری اضافه نشده است.',
          fields: [
            { name: 'image', label: 'تصویر', kind: 'image', full: true },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'caption', label: 'توضیح تصویر', kind: 'textarea', rows: 2 },
          ],
        },
      ],
    },
  ],

  'products.taxonomy': [
    {
      title: 'بخش محصولات در صفحه اصلی',
      description: 'عنوان، زیرعنوان و برچسب دکمه «همه محصولات» که در صفحه اصلی دیده می‌شود.',
      info: [
        {
          title: 'دسته‌بندی‌ها در منوی «دسته‌بندی محصولات» مدیریت می‌شوند',
          description: 'افزودن، ویرایش و ترتیب دسته‌بندی‌ها از منوی دسته‌بندی محصولات انجام می‌شود.',
          href: '/product-categories',
          linkLabel: 'مدیریت دسته‌بندی‌ها',
        },
      ],
      fields: [
        { name: 'categories.title', label: 'عنوان بخش' },
        { name: 'categories.subtitle', label: 'زیرعنوان بخش', kind: 'richtext' },
        { name: 'categories.allLabel', label: 'برچسب «همه محصولات»' },
      ],
    },
  ],

  'products.fallback': [
    {
      title: 'هدر صفحه محصولات',
      description: 'عنوان، زیرعنوان و تصاویر بالای صفحه محصولات.',
      info: [
        {
          title: 'محصولات در منوی «محصولات» مدیریت می‌شوند',
          description: 'تصویر، توضیح، مشخصات فنی و دسته‌بندی هر محصول را از منوی محصولات ویرایش کنید.',
          href: '/products',
          linkLabel: 'مدیریت محصولات',
        },
      ],
      fields: [
        { name: 'products.title', label: 'عنوان صفحه' },
        { name: 'products.subtitle', label: 'زیرعنوان صفحه', kind: 'richtext' },
        { name: 'products.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'products.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
      ],
    },
    {
      title: 'برچسب‌های صفحه محصول',
      description: 'متن‌های کوتاه اطراف اطلاعات فنی در صفحه هر محصول.',
      fields: [
        { name: 'products.structureLabel', label: 'برچسب ساختار لایه‌ها' },
        { name: 'products.thicknessLabel', label: 'برچسب ضخامت کل' },
        { name: 'products.barrierLabel', label: 'برچسب شاخص مانعیت' },
        { name: 'products.minOrderLabel', label: 'برچسب حداقل تیراژ' },
        { name: 'products.applicationsLabel', label: 'برچسب کاربردها' },
        { name: 'products.viewDetailLabel', label: 'برچسب مشاهده جزئیات' },
        { name: 'products.requestQuoteLabel', label: 'برچسب درخواست استعلام' },
        { name: 'products.backToCatalogLabel', label: 'برچسب بازگشت به کاتالوگ' },
      ],
    },
  ],

  'portfolio.page': [
    {
      title: 'تنظیمات صفحه نمونه‌کارها',
      description: 'تصویر بالای صفحه جزئیات نمونه‌کار و برچسب‌های اطلاعات آن.',
      info: [
        {
          title: 'پروژه‌ها و نمونه‌کارها در منوی «نمونه‌کارها» مدیریت می‌شوند',
          description: 'افزودن، ویرایش و ترتیب پروژه‌ها از منوی نمونه‌کارها انجام می‌شود.',
          href: '/portfolio',
          linkLabel: 'مدیریت نمونه‌کارها',
        },
      ],
      fields: [
        { name: 'projects.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'projects.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
        { name: 'projects.clientLabel', label: 'برچسب کارفرما' },
        { name: 'projects.materialLabel', label: 'برچسب ساختار فیلم' },
        { name: 'projects.inspectLabel', label: 'برچسب مشاهده مشخصات' },
      ],
    },
  ],

  'blog.page': [
    {
      title: 'هدر صفحه مقالات',
      description: 'عنوان، زیرعنوان و تصاویر بالای صفحه مقالات.',
      info: [
        {
          title: 'مقالات در منوی «مقالات» مدیریت می‌شوند',
          description: 'نوشتن، ویرایش و انتشار مقاله‌ها از منوی مقالات انجام می‌شود.',
          href: '/articles',
          linkLabel: 'مدیریت مقالات',
        },
      ],
      fields: [
        { name: 'blog.title', label: 'عنوان صفحه' },
        { name: 'blog.subtitle', label: 'زیرعنوان صفحه', kind: 'richtext' },
        { name: 'blog.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'blog.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
      ],
    },
    {
      title: 'جست‌وجو و برچسب‌ها',
      description: 'متن راهنمای جست‌وجو، پیام نتیجه خالی و برچسب‌های صفحه مقالات.',
      fields: [
        { name: 'blog.searchPlaceholder', label: 'متن راهنمای جست‌وجو', full: true },
        { name: 'blog.emptySearch', label: 'پیام وقتی مقاله‌ای پیدا نشد', kind: 'textarea', rows: 2 },
        { name: 'blog.allCategoriesLabel', label: 'برچسب همه مقالات' },
        { name: 'blog.readMore', label: 'متن ادامه مطلب' },
      ],
    },
  ],

  'certifications.page': [
    {
      title: 'هدر صفحه گواهینامه‌ها',
      description: 'عنوان، زیرعنوان و تصاویر بالای صفحه گواهینامه‌ها.',
      info: [
        {
          title: 'گواهینامه‌ها در منوی «گواهینامه‌ها» مدیریت می‌شوند',
          description: 'افزودن، ویرایش و تصویر هر گواهینامه از منوی گواهینامه‌ها انجام می‌شود.',
          href: '/certifications',
          linkLabel: 'مدیریت گواهینامه‌ها',
        },
      ],
      fields: [
        { name: 'certificates.title', label: 'عنوان صفحه' },
        { name: 'certificates.subtitle', label: 'زیرعنوان صفحه', kind: 'richtext' },
        { name: 'certificates.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'certificates.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
      ],
    },
    {
      title: 'ممیزی‌ها و کنترل کیفیت',
      description: 'پروتکل‌های کنترل و ممیزی سالانه کارخانه.',
      fields: [
        { name: 'certificates.auditTitle', label: 'عنوان بخش ممیزی‌ها' },
        {
          name: 'certificates.auditItems',
          label: 'ممیزی‌ها',
          kind: 'list',
          itemLabel: 'ممیزی',
          addLabel: 'افزودن ممیزی',
          emptyText: 'هنوز ممیزی‌ای اضافه نشده است.',
          fields: [
            { name: 'title', label: 'عنوان', full: true },
            { name: 'detail', label: 'شرح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
    {
      title: 'نقاط عطف و دستاوردها',
      description: 'مسیر رشد و استانداردسازی شرکت.',
      fields: [
        { name: 'certificates.milestonesTitle', label: 'عنوان بخش دستاوردها' },
        {
          name: 'certificates.milestones',
          label: 'دستاوردها',
          kind: 'list',
          itemLabel: 'دستاورد',
          addLabel: 'افزودن دستاورد',
          emptyText: 'هنوز دستاوردی اضافه نشده است.',
          fields: [
            { name: 'year', label: 'سال' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'desc', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
  ],

  'capabilities.page': [
    {
      title: 'تصویر صفحه خدمات',
      description: 'تصویری که بالای صفحه خدمات نمایش داده می‌شود.',
      info: [
        {
          title: 'خطوط تولید و دستگاه‌ها در منوی «دستگاه‌ها» مدیریت می‌شوند',
          description: 'اطلاعات هر دستگاه و خط تولید را از منوی دستگاه‌ها ویرایش کنید.',
          href: '/machines',
          linkLabel: 'مدیریت دستگاه‌ها',
        },
        {
          title: 'خدمات در منوی «خدمات» مدیریت می‌شوند',
          description: 'عنوان، توضیح و مشخصات فنی خدمات را از منوی خدمات ویرایش کنید.',
          href: '/services',
          linkLabel: 'مدیریت خدمات',
        },
      ],
      fields: [
        { name: 'capabilities.heroImage', label: 'تصویر هدر صفحه خدمات', kind: 'image' },
      ],
    },
  ],

  'contact.page': [
    {
      title: 'هدر صفحه تماس',
      description: 'عنوان، زیرعنوان و تصاویر بالای صفحه تماس با ما.',
      fields: [
        { name: 'contact.title', label: 'عنوان صفحه' },
        { name: 'contact.subtitle', label: 'زیرعنوان صفحه', kind: 'richtext' },
        { name: 'contact.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'contact.heroImages', label: 'تصاویر دیگر هدر', kind: 'images' },
      ],
    },
    {
      title: 'اطلاعات تماس نمایشی',
      description:
        'آدرس، برچسب‌ها و ساعت کاری صفحه تماس و بخش تماس صفحه اصلی. ایمیل، تلفن‌ها، واتساپ و نقشه از بخش «اطلاعات تماس» قابل ویرایش است.',
      info: [
        {
          title: 'ایمیل، شماره‌های تماس، واتساپ و موقعیت نقشه',
          description: 'این موارد یک‌جا در بخش «اطلاعات تماس و راه‌های ارتباطی» در برند و تنظیمات کلی تغییر می‌کنند.',
          href: '/content/global/brand',
          linkLabel: 'رفتن به اطلاعات تماس',
        },
      ],
      fields: [
        { name: 'contact.addressLabel', label: 'برچسب آدرس' },
        { name: 'contact.addressValue', label: 'آدرس', kind: 'textarea', rows: 2 },
        { name: 'contact.phoneLabel', label: 'برچسب شماره‌های تماس' },
        { name: 'contact.emailLabel', label: 'برچسب ایمیل' },
        { name: 'contact.hoursLabel', label: 'برچسب ساعات پاسخگویی' },
        { name: 'contact.hoursValue', label: 'ساعات پاسخگویی', kind: 'textarea', rows: 2 },
      ],
    },
    {
      title: 'فرم تماس',
      description: 'عنوان فرم، متن‌های راهنمای چند فیلد، دکمه ارسال و پیام موفقیت.',
      fields: [
        { name: 'contact.formTitle', label: 'عنوان فرم تماس' },
        { name: 'contact.phonePlaceholder', label: 'راهنمای فیلد شماره تماس', placeholder: '۰۹۱۲۷۸۰۱۲۴۱' },
        { name: 'contact.emailPlaceholder', label: 'راهنمای فیلد ایمیل', dir: 'ltr', placeholder: 'name@company.com' },
        { name: 'contact.messagePlaceholder', label: 'راهنمای فیلد توضیحات', kind: 'textarea', rows: 2 },
        { name: 'contact.successMessage', label: 'پیام موفقیت', kind: 'textarea', rows: 2 },
      ],
    },
    {
      title: 'پیام‌های خطای فرم',
      description: 'پیام‌هایی که وقتی شماره تماس یا ایمیل اشتباه وارد شود نمایش داده می‌شوند.',
      fields: [
        { name: 'contact.errors.phone', label: 'خطای شماره تماس', kind: 'textarea', rows: 2 },
        { name: 'contact.errors.email', label: 'خطای ایمیل', kind: 'textarea', rows: 2 },
      ],
    },
  ],
};
