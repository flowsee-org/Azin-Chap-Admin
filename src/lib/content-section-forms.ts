/**
 * Explicit form layout for every editable website content section.
 * Each section's JSON blob is mapped to the same visual language as the rest
 * of the admin (Card + FormSection + FieldGrid + standard fields) with
 * Persian labels only, so no raw JSON keys are exposed to editors.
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
  /** Labels used by the `pairs` field kind. */
  itemLabel?: string;
  addLabel?: string;
  emptyText?: string;
  /** Sub-fields used by the `list` field kind. */
  fields?: ContentFieldDef[];
};

export type ContentFormSectionDef = {
  title: string;
  description?: string;
  fields: ContentFieldDef[];
};

const specsField = (hint?: string): ContentFieldDef => ({
  name: 'specs',
  label: 'مشخصات فنی',
  kind: 'pairs',
  itemLabel: 'مشخصه',
  hint,
});

export const SECTION_FORM_CONFIGS: Record<string, ContentFormSectionDef[]> = {
  'brand.global': [
    {
      title: 'اطلاعات برند',
      description: 'نام، شعار، لوگو و متن دکمه‌های اصلی برند در سراسر وب‌سایت استفاده می‌شود.',
      fields: [
        { name: 'brandName', label: 'نام برند' },
        { name: 'brandSub', label: 'شعار برند' },
        { name: 'brandLogo', label: 'لوگوی برند', kind: 'image', hint: 'PNG یا WebP با پس‌زمینه شفاف' },
        { name: 'quoteCta', label: 'متن دکمه استعلام قیمت' },
        { name: 'quoteCtaLink', label: 'لینک دکمه استعلام قیمت', dir: 'ltr', hint: 'برای باز شدن پنجره استعلام مقدار modal یا مسیر صفحه را وارد کنید.' },
        { name: 'langSwitchLabel', label: 'برچسب تغییر زبان', dir: 'ltr', placeholder: 'EN' },
        { name: 'modal.close', label: 'متن دکمه بستن پنجره' },
      ],
    },
    {
      title: 'لینک‌های دکمه‌ها',
      description: 'مسیر مقصد دکمه‌ها و لینک‌های راهبری در صفحات مختلف سایت.',
      fields: [
        { name: 'buttonLinks.contactMap', label: 'لینک نقشه تماس', dir: 'ltr' },
        { name: 'buttonLinks.articleBack', label: 'بازگشت از صفحه مقاله', dir: 'ltr' },
        { name: 'buttonLinks.productBack', label: 'بازگشت از صفحه محصول', dir: 'ltr' },
        { name: 'buttonLinks.homeProducts', label: 'دکمه محصولات در صفحه اصلی', dir: 'ltr' },
        { name: 'buttonLinks.productQuote', label: 'دکمه استعلام در صفحه محصول', dir: 'ltr' },
        { name: 'buttonLinks.homePortfolio', label: 'دکمه نمونه‌کارها در صفحه اصلی', dir: 'ltr' },
        { name: 'buttonLinks.homeCapabilities', label: 'دکمه توانمندی‌ها در صفحه اصلی', dir: 'ltr' },
        { name: 'buttonLinks.aboutCapabilities', label: 'دکمه توانمندی‌ها در صفحه درباره ما', dir: 'ltr' },
        { name: 'buttonLinks.homeSecondaryHero', label: 'دکمه دوم بخش قهرمان', dir: 'ltr' },
      ],
    },
    {
      title: 'اطلاعات تماس',
      description: 'شماره‌ها، ایمیل و لینک‌های تماس و نقشه که در وب‌سایت نمایش داده می‌شوند.',
      fields: [
        { name: 'contactInfo.email', label: 'ایمیل', dir: 'ltr' },
        { name: 'contactInfo.whatsapp', label: 'لینک واتس‌اپ', dir: 'ltr' },
        { name: 'contactInfo.tehranTel', label: 'تلفن دفتر تهران (لینک تماس)', dir: 'ltr' },
        { name: 'contactInfo.factoryTel', label: 'تلفن کارخانه (لینک تماس)', dir: 'ltr' },
        { name: 'contactInfo.mobileTel1', label: 'موبایل ۱ (لینک تماس)', dir: 'ltr' },
        { name: 'contactInfo.mobileTel2', label: 'موبایل ۲ (لینک تماس)', dir: 'ltr' },
        { name: 'contactInfo.salesMobile1', label: 'موبایل فروش ۱' },
        { name: 'contactInfo.salesMobile2', label: 'موبایل فروش ۲' },
        { name: 'contactInfo.tehranPhoneDisplay', label: 'نمایش تلفن دفتر تهران' },
        { name: 'contactInfo.factoryPhoneDisplay', label: 'نمایش تلفن کارخانه' },
        { name: 'contactInfo.factoryFaxDisplay', label: 'نمایش فاکس کارخانه' },
        { name: 'contactInfo.mapLinks.balad', label: 'لینک نقشه بلد', dir: 'ltr' },
        { name: 'contactInfo.mapLinks.google', label: 'لینک نقشه گوگل', dir: 'ltr' },
        { name: 'contactInfo.mapLinks.neshan', label: 'لینک نقشه نشان', dir: 'ltr' },
      ],
    },
  ],

  'home.hero': [
    {
      title: 'بخش قهرمان (Hero)',
      description: 'عنوان، تصاویر اسلاید، دکمه‌ها و شاخص‌های اصلی صفحه اصلی.',
      fields: [
        { name: 'hero.title', label: 'عنوان اصلی', kind: 'textarea', rows: 2 },
        { name: 'hero.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'hero.eyebrow', label: 'پیش‌عنوان' },
        { name: 'hero.image', label: 'تصویر اصلی اسلاید', kind: 'image' },
        { name: 'hero.images', label: 'تصاویر اسلاید', kind: 'images' },
        { name: 'hero.primaryCta', label: 'متن دکمه اصلی' },
        { name: 'hero.secondaryCta', label: 'متن دکمه دوم' },
        {
          name: 'hero.metrics',
          label: 'شاخص‌های کلیدی',
          kind: 'list',
          itemLabel: 'شاخص',
          addLabel: 'افزودن شاخص',
          emptyText: 'هنوز شاخصی اضافه نشده است.',
          fields: [
            { name: 'value', label: 'مقدار' },
            { name: 'label', label: 'عنوان شاخص' },
          ],
        },
      ],
    },
  ],

  'home.services': [
    {
      title: 'عنوان و متن‌های بخش خدمات',
      description: 'عنوان، زیرعنوان و پیش‌عنوان بخش خدمات در صفحه اصلی.',
      fields: [
        { name: 'services.title', label: 'عنوان بخش' },
        { name: 'services.subtitle', label: 'زیرعنوان بخش', kind: 'textarea', rows: 3 },
        { name: 'services.eyebrow', label: 'پیش‌عنوان' },
      ],
    },
    {
      title: 'کارت‌های خدمات',
      description: 'کارت‌های خدمات از منوی «خدمات» مدیریت می‌شوند؛ این فهرست نسخه پشتیبان محتوای صفحه اصلی است.',
      fields: [
        {
          name: 'services.items',
          label: 'خدمات',
          kind: 'list',
          itemLabel: 'خدمت',
          addLabel: 'افزودن خدمت',
          emptyText: 'هنوز خدمتی اضافه نشده است.',
          fields: [
            { name: 'id', label: 'شناسه', dir: 'ltr' },
            { name: 'code', label: 'کد' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'subtitle', label: 'زیرعنوان' },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
            specsField(),
          ],
        },
      ],
    },
  ],

  'home.timeline': [
    {
      title: 'بخش مراحل همکاری',
      description: 'عنوان و مراحل فرآیند سفارش تا تحویل.',
      fields: [
        { name: 'timeline.title', label: 'عنوان بخش' },
        { name: 'timeline.eyebrow', label: 'پیش‌عنوان' },
        { name: 'timeline.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        {
          name: 'timeline.steps',
          label: 'مراحل',
          kind: 'list',
          itemLabel: 'مرحله',
          addLabel: 'افزودن مرحله',
          emptyText: 'هنوز مرحله‌ای اضافه نشده است.',
          fields: [
            { name: 'step', label: 'شماره مرحله' },
            { name: 'duration', label: 'مدت زمان / برچسب' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
  ],

  'home.why-us': [
    {
      title: 'مزیت‌های رقابتی',
      description: 'عنوان، زیرعنوان و شش مزیت کلیدی نمایش داده‌شده در صفحه درباره ما.',
      fields: [
        { name: 'whyUs.title', label: 'عنوان بخش' },
        { name: 'whyUs.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'whyUs.eyebrow', label: 'پیش‌عنوان' },
        {
          name: 'whyUs.items',
          label: 'مزیت‌ها',
          kind: 'list',
          itemLabel: 'مزیت',
          addLabel: 'افزودن مزیت',
          emptyText: 'هنوز مزیتی اضافه نشده است.',
          fields: [
            { name: 'num', label: 'شماره' },
            { name: 'title', label: 'عنوان' },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
  ],

  'about.page': [
    {
      title: 'معرفی و هدر صفحه',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه درباره ما.',
      fields: [
        { name: 'about.title', label: 'عنوان صفحه' },
        { name: 'about.eyebrow', label: 'پیش‌عنوان' },
        { name: 'about.subtitle', label: 'زیرعنوان صفحه', kind: 'textarea', rows: 3 },
        { name: 'about.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'about.heroImages', label: 'تصاویر هدر', kind: 'images' },
        { name: 'about.facilityImage', label: 'تصویر مجموعه / کارخانه', kind: 'image' },
      ],
    },
    {
      title: 'داستان شرکت',
      description: 'عنوان، پیش‌عنوان و پاراگراف‌های پیشینه و افتخارات شرکت.',
      fields: [
        { name: 'about.storyTitle', label: 'عنوان بخش داستان', full: true },
        { name: 'about.storyEyebrow', label: 'پیش‌عنوان داستان' },
        { name: 'about.storyParagraphs', label: 'پاراگراف‌های داستان', kind: 'lines', hint: 'هر پاراگراف در یک خط' },
      ],
    },
    {
      title: 'آمار کلیدی',
      description: 'آمار نمایش داده‌شده در بخش «در یک نگاه».',
      fields: [
        {
          name: 'about.stats',
          label: 'آمار',
          kind: 'list',
          itemLabel: 'آمار',
          addLabel: 'افزودن آمار',
          emptyText: 'هنوز آماری اضافه نشده است.',
          fields: [
            { name: 'value', label: 'مقدار' },
            { name: 'label', label: 'عنوان' },
          ],
        },
      ],
    },
    {
      title: 'ماموریت و چشم‌انداز',
      description: 'کارت‌های ماموریت و چشم‌انداز سازمانی.',
      fields: [
        { name: 'about.missionTitle', label: 'عنوان بخش' },
        { name: 'about.missionEyebrow', label: 'پیش‌عنوان' },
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
      description: 'اصول حرفه‌ای در همکاری با برندها.',
      fields: [
        { name: 'about.valuesTitle', label: 'عنوان بخش ارزش‌ها' },
        { name: 'about.valuesEyebrow', label: 'پیش‌عنوان ارزش‌ها' },
        {
          name: 'about.values',
          label: 'ارزش‌ها',
          kind: 'list',
          itemLabel: 'ارزش',
          addLabel: 'افزودن ارزش',
          emptyText: 'هنوز ارزشی اضافه نشده است.',
          fields: [
            { name: 'num', label: 'شماره' },
            { name: 'title', label: 'عنوان' },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
    {
      title: 'گالری تصاویر',
      description: 'تصاویر و توضیح کارت‌های گالری مجموعه.',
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
            { name: 'title', label: 'عنوان' },
            { name: 'caption', label: 'توضیح تصویر', kind: 'textarea', rows: 2 },
          ],
        },
      ],
    },
  ],

  'products.taxonomy': [
    {
      title: 'عنوان بخش دسته‌بندی‌ها',
      description: 'عنوان، زیرعنوان و برچسب بخش دسته‌بندی‌های نمایشی محصولات.',
      fields: [
        { name: 'categories.title', label: 'عنوان بخش' },
        { name: 'categories.subtitle', label: 'زیرعنوان بخش', kind: 'textarea', rows: 3 },
        { name: 'categories.eyebrow', label: 'پیش‌عنوان' },
        { name: 'categories.allLabel', label: 'برچسب «همه محصولات»' },
      ],
    },
    {
      title: 'کارت‌های دسته‌بندی',
      description: 'دسته‌بندی‌های نمایشی صفحه محصولات و صفحه اصلی.',
      fields: [
        {
          name: 'categories.items',
          label: 'دسته‌بندی‌ها',
          kind: 'list',
          itemLabel: 'دسته‌بندی',
          addLabel: 'افزودن دسته‌بندی',
          emptyText: 'هنوز دسته‌بندی‌ای اضافه نشده است.',
          fields: [
            { name: 'id', label: 'شناسه', dir: 'ltr' },
            { name: 'shortLabel', label: 'برچسب کوتاه' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'subtitle', label: 'زیرعنوان' },
            { name: 'specCode', label: 'کد فنی', dir: 'ltr' },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
            { name: 'films', label: 'فیلم‌ها', kind: 'lines', hint: 'هر مورد در یک خط' },
          ],
        },
      ],
    },
  ],

  'products.fallback': [
    {
      title: 'عنوان و هدر صفحه محصولات',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه محصولات.',
      fields: [
        { name: 'products.title', label: 'عنوان صفحه' },
        { name: 'products.eyebrow', label: 'پیش‌عنوان' },
        { name: 'products.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'products.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'products.heroImages', label: 'تصاویر هدر', kind: 'images' },
      ],
    },
    {
      title: 'برچسب‌های صفحه و کاتالوگ',
      description: 'برچسب‌های ساختار، ضخامت، مانعیت، سفارش و دکمه‌های صفحه محصول.',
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
    {
      title: 'کاتالوگ پشتیبان محصولات',
      description: 'محصولات پشتیبان در صورت قطع API محصولات؛ محصولات اصلی از منوی «محصولات» مدیریت می‌شوند.',
      fields: [
        {
          name: 'products.items',
          label: 'محصولات پشتیبان',
          kind: 'list',
          itemLabel: 'محصول',
          addLabel: 'افزودن محصول',
          emptyText: 'هنوز محصولی اضافه نشده است.',
          fields: [
            { name: 'slug', label: 'نامک (Slug)', dir: 'ltr' },
            { name: 'specCode', label: 'کد محصول', dir: 'ltr' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'subtitle', label: 'زیرعنوان' },
            { name: 'category', label: 'دسته (شناسه)', dir: 'ltr' },
            { name: 'categoryLabel', label: 'نام دسته' },
            { name: 'summary', label: 'خلاصه', kind: 'textarea', rows: 3 },
            { name: 'image', label: 'تصویر اصلی', kind: 'image' },
            { name: 'gallery', label: 'گالری تصاویر', kind: 'images' },
            { name: 'thickness', label: 'ضخامت' },
            { name: 'layerStructure', label: 'ساختار لایه‌ها', dir: 'ltr' },
            { name: 'barrierSpec', label: 'مشخصات مانعیت', dir: 'ltr', full: true },
            { name: 'minOrder', label: 'حداقل سفارش' },
            { name: 'applications', label: 'کاربردها', kind: 'lines', hint: 'هر مورد در یک خط' },
            specsField(),
          ],
        },
      ],
    },
  ],

  'portfolio.page': [
    {
      title: 'عنوان و هدر صفحه نمونه‌کارها',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه نمونه‌کارها.',
      fields: [
        { name: 'projects.title', label: 'عنوان صفحه' },
        { name: 'projects.eyebrow', label: 'پیش‌عنوان' },
        { name: 'projects.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'projects.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'projects.heroImages', label: 'تصاویر هدر', kind: 'images' },
      ],
    },
    {
      title: 'فیلترها و برچسب‌ها',
      description: 'فیلترهای دسته‌بندی و برچسب‌های کارت‌های نمونه‌کار.',
      fields: [
        { name: 'projects.filterAll', label: 'برچسب «همه پروژه‌ها»' },
        { name: 'projects.clientLabel', label: 'برچسب کارفرما' },
        { name: 'projects.materialLabel', label: 'برچسب ساختار فیلم' },
        { name: 'projects.inspectLabel', label: 'برچسب مشاهده مشخصات' },
        { name: 'projects.filters', label: 'فیلترهای دسته‌بندی', kind: 'lines', hint: 'هر دسته در یک خط' },
      ],
    },
    {
      title: 'پروژه‌های نمونه',
      description: 'پروژه‌های اصلی از منوی «نمونه‌کارها» مدیریت می‌شوند؛ این فهرست نسخه پشتیبان محتوای صفحه است.',
      fields: [
        {
          name: 'projects.items',
          label: 'پروژه‌ها',
          kind: 'list',
          itemLabel: 'پروژه',
          addLabel: 'افزودن پروژه',
          emptyText: 'هنوز پروژه‌ای اضافه نشده است.',
          fields: [
            { name: 'id', label: 'شناسه', dir: 'ltr' },
            { name: 'slug', label: 'نامک (Slug)', dir: 'ltr' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'category', label: 'دسته‌بندی' },
            { name: 'client', label: 'کارفرما' },
            { name: 'material', label: 'ساختار فیلم' },
            { name: 'featured', label: 'پروژه شاخص', kind: 'boolean' },
            { name: 'image', label: 'تصویر اصلی', kind: 'image' },
            { name: 'summary', label: 'خلاصه', kind: 'textarea', rows: 3 },
            { name: 'content', label: 'متن کامل پروژه', kind: 'richtext' },
            { name: 'gallery', label: 'گالری تصاویر', kind: 'images' },
            { name: 'videos', label: 'فیلم‌ها', kind: 'lines', dir: 'ltr', hint: 'هر آدرس ویدیو در یک خط' },
          ],
        },
      ],
    },
  ],

  'blog.page': [
    {
      title: 'عنوان و هدر صفحه مقالات',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه مقالات.',
      fields: [
        { name: 'blog.title', label: 'عنوان صفحه' },
        { name: 'blog.eyebrow', label: 'پیش‌عنوان' },
        { name: 'blog.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'blog.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'blog.heroImages', label: 'تصاویر هدر', kind: 'images' },
      ],
    },
    {
      title: 'جست‌وجو و برچسب‌ها',
      description: 'متن راهنمای جست‌وجو، پیام نتیجه خالی و برچسب‌های صفحه مقالات.',
      fields: [
        { name: 'blog.searchPlaceholder', label: 'متن راهنمای جست‌وجو', full: true },
        { name: 'blog.emptySearch', label: 'پیام نتیجه خالی', kind: 'textarea', rows: 2 },
        { name: 'blog.allCategoriesLabel', label: 'برچسب همه مقالات' },
        { name: 'blog.readMore', label: 'متن ادامه مطلب' },
      ],
    },
    {
      title: 'مقالات صفحه',
      description: 'مقالات اصلی از منوی «مقالات» مدیریت می‌شوند؛ این فهرست نسخه پشتیبان محتوای صفحه است.',
      fields: [
        {
          name: 'blog.items',
          label: 'مقالات',
          kind: 'list',
          itemLabel: 'مقاله',
          addLabel: 'افزودن مقاله',
          emptyText: 'هنوز مقاله‌ای اضافه نشده است.',
          fields: [
            { name: 'id', label: 'شناسه', dir: 'ltr' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'date', label: 'تاریخ' },
            { name: 'category', label: 'دسته‌بندی' },
            { name: 'readTime', label: 'زمان مطالعه' },
            { name: 'featured', label: 'مقاله ویژه', kind: 'boolean' },
            { name: 'image', label: 'تصویر شاخص', kind: 'image' },
            { name: 'excerpt', label: 'خلاصه', kind: 'textarea', rows: 2 },
            { name: 'content', label: 'متن کامل مقاله', kind: 'richtext' },
          ],
        },
      ],
    },
  ],

  'certifications.page': [
    {
      title: 'عنوان و هدر صفحه گواهینامه‌ها',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه گواهینامه‌ها.',
      fields: [
        { name: 'certificates.title', label: 'عنوان صفحه' },
        { name: 'certificates.eyebrow', label: 'پیش‌عنوان' },
        { name: 'certificates.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'certificates.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'certificates.heroImages', label: 'تصاویر هدر', kind: 'images' },
        { name: 'certificates.note', label: 'یادداشت صفحه', kind: 'textarea', rows: 2 },
      ],
    },
    {
      title: 'گواهینامه‌ها',
      description: 'کارت‌های گواهینامه؛ گواهینامه‌های اصلی از منوی «گواهینامه‌ها» مدیریت می‌شوند.',
      fields: [
        {
          name: 'certificates.items',
          label: 'گواهینامه‌ها',
          kind: 'list',
          itemLabel: 'گواهینامه',
          addLabel: 'افزودن گواهینامه',
          emptyText: 'هنوز گواهینامه‌ای اضافه نشده است.',
          fields: [
            { name: 'code', label: 'کد گواهینامه' },
            { name: 'title', label: 'عنوان' },
            { name: 'issuer', label: 'صادرکننده / توضیح' },
            { name: 'status', label: 'وضعیت' },
            { name: 'scope', label: 'دامنه', kind: 'textarea', rows: 2 },
            { name: 'image', label: 'تصویر', kind: 'image' },
          ],
        },
      ],
    },
    {
      title: 'ممیزی‌ها و کنترل‌ها',
      description: 'پروتکل‌های کنترل و ممیزی سالانه کارخانه.',
      fields: [
        { name: 'certificates.auditTitle', label: 'عنوان بخش ممیزی‌ها', full: true },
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
        { name: 'certificates.milestonesEyebrow', label: 'پیش‌عنوان دستاوردها' },
        {
          name: 'certificates.milestones',
          label: 'دستاوردها',
          kind: 'list',
          itemLabel: 'دستاورد',
          addLabel: 'افزودن دستاورد',
          emptyText: 'هنوز دستاوردی اضافه نشده است.',
          fields: [
            { name: 'year', label: 'سال' },
            { name: 'title', label: 'عنوان' },
            { name: 'desc', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
  ],

  'capabilities.page': [
    {
      title: 'عنوان و هدر صفحه توانمندی‌ها',
      description: 'عنوان، زیرعنوان و تصاویر هدر صفحه توانمندی‌ها.',
      fields: [
        { name: 'capabilities.title', label: 'عنوان صفحه' },
        { name: 'capabilities.eyebrow', label: 'پیش‌عنوان' },
        { name: 'capabilities.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'capabilities.allLinesLabel', label: 'برچسب همه خطوط تولید' },
        { name: 'capabilities.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'capabilities.heroImages', label: 'تصاویر هدر', kind: 'images' },
      ],
    },
    {
      title: 'خطوط تولید',
      description: 'خطوط تولید اصلی از منوی «دستگاه‌ها» مدیریت می‌شوند؛ این فهرست نسخه پشتیبان محتوای صفحه است.',
      fields: [
        {
          name: 'capabilities.lines',
          label: 'خطوط تولید',
          kind: 'list',
          itemLabel: 'خط تولید',
          addLabel: 'افزودن خط تولید',
          emptyText: 'هنوز خط تولیدی اضافه نشده است.',
          fields: [
            { name: 'id', label: 'شناسه', dir: 'ltr' },
            { name: 'code', label: 'کد' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'category', label: 'دسته‌بندی' },
            { name: 'subtitle', label: 'زیرعنوان' },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
            specsField(),
          ],
        },
      ],
    },
    {
      title: 'آزمایشگاه کنترل کیفیت',
      description: 'عنوان، زیرعنوان و تست‌های آزمایشگاه کنترل کیفیت.',
      fields: [
        { name: 'capabilities.qcTitle', label: 'عنوان بخش کنترل کیفیت' },
        { name: 'capabilities.qcEyebrow', label: 'پیش‌عنوان کنترل کیفیت' },
        { name: 'capabilities.qcSubtitle', label: 'زیرعنوان بخش کنترل کیفیت', kind: 'textarea', rows: 3 },
        {
          name: 'capabilities.qcTests',
          label: 'تست‌های کنترل کیفیت',
          kind: 'list',
          itemLabel: 'تست',
          addLabel: 'افزودن تست',
          emptyText: 'هنوز تستی اضافه نشده است.',
          fields: [
            { name: 'code', label: 'کد تست', dir: 'ltr' },
            { name: 'standard', label: 'استاندارد' },
            { name: 'title', label: 'عنوان', full: true },
            { name: 'description', label: 'توضیح', kind: 'textarea', rows: 3 },
          ],
        },
      ],
    },
  ],

  'contact.page': [
    {
      title: 'عنوان و هدر صفحه تماس',
      description: 'عنوان، زیرعنوان، عنوان فرم و تصاویر هدر صفحه تماس با ما.',
      fields: [
        { name: 'contact.title', label: 'عنوان صفحه' },
        { name: 'contact.eyebrow', label: 'پیش‌عنوان' },
        { name: 'contact.subtitle', label: 'زیرعنوان', kind: 'textarea', rows: 3 },
        { name: 'contact.formTitle', label: 'عنوان فرم تماس' },
        { name: 'contact.heroImage', label: 'تصویر اصلی هدر', kind: 'image' },
        { name: 'contact.heroImages', label: 'تصاویر هدر', kind: 'images' },
      ],
    },
    {
      title: 'اطلاعات تماس نمایشی',
      description: 'تلفن، ایمیل، آدرس و ساعات پاسخگویی نمایش داده‌شده در صفحه تماس.',
      fields: [
        { name: 'contact.phoneLabel', label: 'برچسب تلفن' },
        { name: 'contact.phoneValue', label: 'شماره تماس', kind: 'textarea', rows: 2 },
        { name: 'contact.emailLabel', label: 'برچسب ایمیل' },
        { name: 'contact.emailValue', label: 'ایمیل', dir: 'ltr' },
        { name: 'contact.addressLabel', label: 'برچسب آدرس' },
        { name: 'contact.addressValue', label: 'آدرس', kind: 'textarea', rows: 2 },
        { name: 'contact.hoursLabel', label: 'برچسب ساعات پاسخگویی' },
        { name: 'contact.hoursValue', label: 'ساعات پاسخگویی', kind: 'textarea', rows: 2 },
      ],
    },
    {
      title: 'برچسب‌ها و متن‌های فرم',
      description: 'برچسب فیلدها، متن‌های راهنما، دکمه ارسال و پیام موفقیت فرم استعلام.',
      fields: [
        { name: 'contact.nameLabel', label: 'برچسب نام' },
        { name: 'contact.namePlaceholder', label: 'راهنمای نام' },
        { name: 'contact.emailInputLabel', label: 'برچسب ایمیل فرم' },
        { name: 'contact.emailPlaceholder', label: 'راهنمای ایمیل', dir: 'ltr' },
        { name: 'contact.phoneInputLabel', label: 'برچسب تلفن فرم' },
        { name: 'contact.phonePlaceholder', label: 'راهنمای تلفن' },
        { name: 'contact.companyLabel', label: 'برچسب شرکت' },
        { name: 'contact.companyPlaceholder', label: 'راهنمای شرکت' },
        { name: 'contact.productLabel', label: 'برچسب نوع محصول' },
        { name: 'contact.productPlaceholder', label: 'راهنمای نوع محصول' },
        { name: 'contact.quantityLabel', label: 'برچسب تیراژ' },
        { name: 'contact.quantityPlaceholder', label: 'راهنمای تیراژ' },
        { name: 'contact.messageLabel', label: 'برچسب توضیحات' },
        { name: 'contact.messagePlaceholder', label: 'راهنمای توضیحات', kind: 'textarea', rows: 2 },
        { name: 'contact.submitButton', label: 'متن دکمه ارسال' },
        { name: 'contact.successMessage', label: 'پیام موفقیت', kind: 'textarea', rows: 2 },
      ],
    },
    {
      title: 'پیام‌های خطای فرم',
      description: 'پیام‌های اعتبارسنجی نمایش داده‌شده برای فیلدهای فرم تماس.',
      fields: [
        { name: 'contact.errors.name', label: 'خطای نام', kind: 'textarea', rows: 2 },
        { name: 'contact.errors.email', label: 'خطای ایمیل', kind: 'textarea', rows: 2 },
        { name: 'contact.errors.phone', label: 'خطای تلفن', kind: 'textarea', rows: 2 },
        { name: 'contact.errors.company', label: 'خطای شرکت', kind: 'textarea', rows: 2 },
      ],
    },
  ],
};
