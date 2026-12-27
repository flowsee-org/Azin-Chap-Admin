import type { Locale } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type Dict = Record<string, unknown>;

function isPlainObject(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function mergeDeep(base: unknown, override: unknown): unknown {
  if (override === undefined || override === null) return base;
  if (Array.isArray(override)) {
    if (Array.isArray(base)) {
      return override.map((item, index) => (index < base.length ? mergeDeep(base[index], item) : item));
    }
    return override;
  }
  if (isPlainObject(override)) {
    const result: Dict = isPlainObject(base) ? { ...base } : {};
    for (const key of Object.keys(override)) {
      result[key] = mergeDeep(result[key], override[key]);
    }
    return result;
  }
  return override;
}

export function localized<T extends { locale: Locale }>(rows: T[], field: keyof T, locale: 'fa' | 'en', fallback = '') {
  const exact = rows.find((row) => row.locale === locale);
  const fa = rows.find((row) => row.locale === 'fa');
  const value = exact?.[field] ?? fa?.[field] ?? fallback;
  return String(value ?? '');
}

export async function listSections() {
  return prisma.contentSection.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
}

export type PublicSection = {
  id: string;
  key: string;
  page: string;
  groupFa: string;
  groupEn: string | null;
  labelFa: string;
  labelEn: string;
  descriptionFa: string | null;
  descriptionEn: string | null;
  icon: string | null;
  sortOrder: number;
  active: boolean;
  dataFa: unknown;
  dataEn: unknown;
  updatedAt: Date;
  createdAt: Date;
};

export function mapSection(section: PublicSection) {
  return {
    id: section.id,
    key: section.key,
    page: section.page,
    groupFa: section.groupFa,
    groupEn: section.groupEn,
    labelFa: section.labelFa,
    labelEn: section.labelEn,
    descriptionFa: section.descriptionFa,
    descriptionEn: section.descriptionEn,
    icon: section.icon,
    sortOrder: section.sortOrder,
    active: section.active,
    dataFa: section.dataFa,
    dataEn: section.dataEn,
    data: { fa: section.dataFa, en: section.dataEn },
    updatedAt: section.updatedAt.toISOString(),
    createdAt: section.createdAt.toISOString(),
  };
}

export type ServicePublic = {
  id: string;
  slug: string;
  code: string;
  icon: string;
  featured: boolean;
  sortOrder: number;
  title: { fa: string; en: string };
  subtitle: { fa: string; en: string };
  description: { fa: string; en: string };
  image: string;
  gallery: string[];
  specs: Array<{ label: { fa: string; en: string }; value: { fa: string; en: string } }>;
  specsFa: Array<{ label: string; value: string }>;
  specsEn: Array<{ label: string; value: string }>;
  updatedAt: string;
};

function toStringPairs(value: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Dict => isPlainObject(item))
    .map((item) => ({ label: String(item.label ?? ''), value: String(item.value ?? '') }))
    .filter((item) => item.label || item.value);
}

export async function loadServicesPublic(): Promise<ServicePublic[]> {
  const rows = await prisma.service.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
    include: {
      texts: true,
      cover: true,
      images: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
    },
  });
  return rows.map((row, index) => {
    const fa = row.texts.find((text) => text.locale === 'fa');
    const en = row.texts.find((text) => text.locale === 'en') || fa;
    const specsFa = toStringPairs(fa?.specs);
    const specsEn = toStringPairs(en?.specs);
    const specs = Array.from({ length: Math.max(specsFa.length, specsEn.length) }).map((_, specIndex) => ({
      label: {
        fa: specsFa[specIndex]?.label ?? specsEn[specIndex]?.label ?? '',
        en: specsEn[specIndex]?.label ?? specsFa[specIndex]?.label ?? '',
      },
      value: {
        fa: specsFa[specIndex]?.value ?? specsEn[specIndex]?.value ?? '',
        en: specsEn[specIndex]?.value ?? specsFa[specIndex]?.value ?? '',
      },
    }));
    const gallery = row.images.map((image) => image.media.publicUrl || '').filter(Boolean);
    const image = row.cover?.publicUrl || gallery[0] || '';
    return {
      id: row.slug,
      slug: row.slug,
      code: row.code || '',
      icon: row.iconName || '',
      featured: row.featured,
      sortOrder: row.sortOrder,
      title: { fa: fa?.title || '', en: en?.title || fa?.title || '' },
      subtitle: { fa: fa?.summary || '', en: en?.summary || fa?.summary || '' },
      description: { fa: fa?.description || '', en: en?.description || fa?.description || '' },
      image,
      gallery: gallery.length ? gallery : image ? [image] : [],
      specs,
      specsFa,
      specsEn,
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

export type MachinePublic = {
  id: string;
  slug: string;
  code: string;
  model: string | null;
  type: string;
  active: boolean;
  sortOrder: number;
  title: { fa: string; en: string };
  subtitle: { fa: string; en: string };
  category: { fa: string; en: string };
  description: { fa: string; en: string };
  specs: Array<{ label: { fa: string; en: string }; value: { fa: string; en: string } }>;
  updatedAt: string;
};

export async function loadMachinesPublic(): Promise<MachinePublic[]> {
  const rows = await prisma.machine.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }],
    include: { texts: true },
  });
  return rows.map((row) => {
    const fa = row.texts.find((text) => text.locale === 'fa');
    const en = row.texts.find((text) => text.locale === 'en') || fa;
    const specsFa = toStringPairs(fa?.specs);
    const specsEn = toStringPairs(en?.specs);
    const specs = Array.from({ length: Math.max(specsFa.length, specsEn.length) }).map((_, specIndex) => ({
      label: {
        fa: specsFa[specIndex]?.label ?? specsEn[specIndex]?.label ?? '',
        en: specsEn[specIndex]?.label ?? specsFa[specIndex]?.label ?? '',
      },
      value: {
        fa: specsFa[specIndex]?.value ?? specsEn[specIndex]?.value ?? '',
        en: specsEn[specIndex]?.value ?? specsFa[specIndex]?.value ?? '',
      },
    }));
    return {
      id: row.slug,
      slug: row.slug,
      code: fa?.code || row.model || '',
      model: row.model,
      type: row.type,
      active: row.active,
      sortOrder: row.sortOrder,
      title: { fa: fa?.name || '', en: en?.name || fa?.name || '' },
      subtitle: { fa: fa?.subtitle || fa?.speed || '', en: en?.subtitle || en?.speed || fa?.subtitle || '' },
      category: { fa: fa?.category || '', en: en?.category || fa?.category || '' },
      description: { fa: fa?.description || '', en: en?.description || fa?.description || '' },
      specs,
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

export type ProjectPublic = {
  id: string;
  slug: string;
  featured: boolean;
  sortOrder: number;
  status: string;
  title: { fa: string; en: string };
  category: { fa: string; en: string };
  client: { fa: string; en: string };
  material: { fa: string; en: string };
  summary: { fa: string; en: string };
  content: { fa: string; en: string };
  image: string;
  gallery: string[];
  productId: string | null;
  productSlug: string | null;
  updatedAt: string;
};

export async function loadPortfolioPublic(): Promise<ProjectPublic[]> {
  const rows = await prisma.portfolioProject.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { updatedAt: 'desc' }],
    include: {
      texts: true,
      cover: true,
      product: { select: { id: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' }, include: { media: true } },
    },
  });
  return rows.map((row) => {
    const fa = row.texts.find((text) => text.locale === 'fa');
    const en = row.texts.find((text) => text.locale === 'en') || fa;
    const gallery = row.images.map((image) => image.media.publicUrl || '').filter(Boolean);
    const image = row.cover?.publicUrl || gallery[0] || '';
    return {
      id: row.slug,
      slug: row.slug,
      featured: row.featured,
      sortOrder: row.sortOrder,
      status: row.status,
      title: { fa: fa?.title || '', en: en?.title || fa?.title || '' },
      category: { fa: fa?.industry || '', en: en?.industry || fa?.industry || '' },
      client: { fa: fa?.clientName || '', en: en?.clientName || fa?.clientName || '' },
      material: { fa: fa?.material || '', en: en?.material || fa?.material || '' },
      summary: { fa: fa?.summary || '', en: en?.summary || fa?.summary || '' },
      content: { fa: fa?.description || '', en: en?.description || fa?.description || '' },
      image,
      gallery: gallery.length ? gallery : image ? [image] : [],
      productId: row.productId,
      productSlug: row.product?.slug || null,
      updatedAt: row.updatedAt.toISOString(),
    };
  });
}

export type CertificationPublic = {
  id: string;
  code: string;
  active: boolean;
  sortOrder: number;
  image: string;
  title: { fa: string; en: string };
  issuer: { fa: string; en: string };
  description: { fa: string; en: string };
  status: { fa: string; en: string };
  scope: { fa: string; en: string };
  issuedAt: string | null;
  expiresAt: string | null;
};

export async function loadCertificationsPublic(): Promise<CertificationPublic[]> {
  const rows = await prisma.certification.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }],
    include: { texts: true, document: true },
  });
  return rows.map((row) => {
    const fa = row.texts.find((text) => text.locale === 'fa');
    const en = row.texts.find((text) => text.locale === 'en') || fa;
    return {
      id: row.id,
      code: row.code || '',
      active: row.active,
      sortOrder: row.sortOrder,
      image: row.document?.publicUrl || '',
      title: { fa: fa?.title || '', en: en?.title || fa?.title || '' },
      issuer: { fa: fa?.issuer || '', en: en?.issuer || fa?.issuer || '' },
      description: { fa: fa?.description || '', en: en?.description || fa?.description || '' },
      status: { fa: fa?.status || '', en: en?.status || fa?.status || '' },
      scope: { fa: fa?.scope || '', en: en?.scope || fa?.scope || '' },
      issuedAt: row.issuedAt?.toISOString() || null,
      expiresAt: row.expiresAt?.toISOString() || null,
    };
  });
}

export type TestimonialPublic = {
  id: string;
  authorName: string;
  role: { fa: string; en: string };
  company: string;
  rating: number | null;
  featured: boolean;
  quote: { fa: string; en: string };
};

export async function loadTestimonialsPublic(): Promise<TestimonialPublic[]> {
  const rows = await prisma.testimonial.findMany({
    where: { published: true },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }],
    include: { texts: true, client: true },
  });
  return rows.map((row) => {
    const fa = row.texts.find((text) => text.locale === 'fa');
    const en = row.texts.find((text) => text.locale === 'en') || fa;
    return {
      id: row.id,
      authorName: row.authorName,
      role: { fa: row.authorTitleFa || '', en: row.authorTitleEn || row.authorTitleFa || '' },
      company: row.client?.name || '',
      rating: row.rating,
      featured: row.featured,
      quote: { fa: fa?.quote || '', en: en?.quote || fa?.quote || '' },
    };
  });
}

export async function loadCompanyPublic() {
  const company = await prisma.company.findFirst({
    include: {
      translations: true,
      contacts: { where: { isPublic: true }, orderBy: { sortOrder: 'asc' } },
      addresses: { where: { isPublic: true } },
      hours: { orderBy: { dayOfWeek: 'asc' } },
      metrics: { where: { visible: true }, orderBy: { sortOrder: 'asc' } },
      logo: true,
    },
  });
  if (!company) return null;
  return {
    id: company.id,
    brandName: company.brandName,
    legalName: company.legalName,
    websiteUrl: company.websiteUrl,
    foundedYear: company.foundedYear,
    logoUrl: company.logo?.publicUrl || '',
    translations: company.translations.map((entry) => ({
      locale: entry.locale,
      tagline: entry.tagline,
      aboutShort: entry.aboutShort,
      aboutLong: entry.aboutLong,
      mission: entry.mission,
      vision: entry.vision,
    })),
    contacts: company.contacts.map((contact) => ({
      id: contact.id,
      type: contact.type,
      label: contact.label,
      value: contact.value,
      isPrimary: contact.isPrimary,
      sortOrder: contact.sortOrder,
    })),
    addresses: company.addresses.map((address) => ({
      id: address.id,
      kind: address.kind,
      label: address.label,
      addressFa: address.addressFa,
      addressEn: address.addressEn,
      city: address.city,
      region: address.region,
      country: address.country,
      postalCode: address.postalCode,
      latitude: address.latitude != null ? Number(address.latitude) : null,
      longitude: address.longitude != null ? Number(address.longitude) : null,
      mapUrl: address.mapUrl,
    })),
    hours: company.hours.map((hour) => ({
      dayOfWeek: hour.dayOfWeek,
      opensAt: hour.opensAt,
      closesAt: hour.closesAt,
      isClosed: hour.isClosed,
      noteFa: hour.noteFa,
      noteEn: hour.noteEn,
    })),
    metrics: company.metrics.map((metric) => ({
      key: metric.key,
      value: Number(metric.value),
      labelFa: metric.labelFa,
      labelEn: metric.labelEn,
      suffixFa: metric.suffixFa,
      suffixEn: metric.suffixEn,
      sortOrder: metric.sortOrder,
    })),
  };
}

/**
 * Builds the website override document from every active section and overlays
 * published entities (services, portfolio, certificates, machines, quotes) so
 * edits in the entity managers immediately drive the public website.
 */
export async function buildSiteContent(): Promise<{ content: { fa: Dict; en: Dict }; updatedAt: string | null }> {
  const sections = await listSections();
  const content: { fa: Dict; en: Dict } = { fa: {}, en: {} };

  for (const section of sections) {
    content.fa = mergeDeep(content.fa, section.dataFa) as Dict;
    content.en = mergeDeep(content.en, section.dataEn) as Dict;
  }

  const [services, projects, certifications, machines, testimonials] = await Promise.all([
    loadServicesPublic(),
    loadPortfolioPublic(),
    loadCertificationsPublic(),
    loadMachinesPublic(),
    loadTestimonialsPublic(),
  ]);

  if (services.length) {
    for (const lang of ['fa', 'en'] as const) {
      const target = isPlainObject(content[lang].services) ? content[lang].services as Dict : {};
      const items = services.map((service) => ({
        id: service.id,
        code: service.code,
        icon: service.icon,
        featured: service.featured,
        title: service.title[lang],
        subtitle: service.subtitle[lang],
        description: service.description[lang],
        image: service.image,
        gallery: service.gallery,
        specs: service.specs.map((spec) => ({ label: spec.label[lang], value: spec.value[lang] })),
      }));
      content[lang].services = { ...target, items };
    }
  }

  if (projects.length) {
    for (const lang of ['fa', 'en'] as const) {
      const target = isPlainObject(content[lang].projects) ? content[lang].projects as Dict : {};
      const items = projects.map((project) => ({
        id: project.slug,
        slug: project.slug,
        title: project.title[lang],
        category: project.category[lang],
        client: project.client[lang],
        material: project.material[lang],
        image: project.image,
        summary: project.summary[lang],
        featured: project.featured,
        content: project.content[lang],
        gallery: project.gallery,
        productSlug: project.productSlug || '',
        videos: [],
      }));
      content[lang].projects = { ...target, items };
    }
  }

  if (certifications.length) {
    for (const lang of ['fa', 'en'] as const) {
      const target = isPlainObject(content[lang].certificates) ? content[lang].certificates as Dict : {};
      const items = certifications.map((cert) => ({
        image: cert.image,
        code: cert.code,
        title: cert.title[lang],
        issuer: cert.issuer[lang],
        description: cert.description[lang],
        status: cert.status[lang],
        scope: cert.scope[lang],
      }));
      content[lang].certificates = { ...target, items };
    }
  }

  if (machines.length) {
    for (const lang of ['fa', 'en'] as const) {
      const target = isPlainObject(content[lang].capabilities) ? content[lang].capabilities as Dict : {};
      const lines = machines.map((machine) => ({
        id: machine.slug,
        code: machine.code,
        category: machine.category[lang],
        title: machine.title[lang],
        subtitle: machine.subtitle[lang],
        description: machine.description[lang],
        specs: machine.specs.map((spec) => ({ label: spec.label[lang], value: spec.value[lang] })),
      }));
      content[lang].capabilities = { ...target, lines };
    }
  }

  if (testimonials.length) {
    for (const lang of ['fa', 'en'] as const) {
      const target = isPlainObject(content[lang].testimonials) ? content[lang].testimonials as Dict : {};
      const items = testimonials.map((testimonial) => ({
        id: testimonial.id,
        name: testimonial.authorName,
        role: testimonial.role[lang],
        company: testimonial.company,
        quote: testimonial.quote[lang],
      }));
      content[lang].testimonials = { ...target, items };
    }
  }

  const timestamps = sections.map((section) => section.updatedAt.getTime()).filter((value) => Number.isFinite(value));
  const updatedAt = timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null;
  return { content, updatedAt };
}

export function navigationFromContent(content: { fa: Dict; en: Dict }) {
  const raw = content.fa.navigation as Dict | undefined;
  const rawEn = content.en.navigation as Dict | undefined;
  const items = Array.isArray(raw?.items) ? raw?.items as Array<Record<string, unknown>> : [];
  if (!items.length) return [];
  const itemsEn = Array.isArray(rawEn?.items) ? rawEn?.items as Array<Record<string, unknown>> : [];
  return items
    .filter((item) => item.visible !== false)
    .map((item, index) => {
      const enItem = itemsEn.find((entry) => entry.id === item.id) || itemsEn[index] || {};
      return {
        id: String(item.id ?? `item-${index}`),
        href: String(item.href ?? '/'),
        labelFa: String(item.labelFa ?? ''),
        labelEn: String(item.labelEn ?? enItem.labelEn ?? ''),
        fullLabelFa: String(item.fullLabelFa ?? item.labelFa ?? ''),
        fullLabelEn: String(item.fullLabelEn ?? enItem.fullLabelEn ?? item.labelEn ?? ''),
        visible: item.visible !== false,
        sortOrder: Number(item.sortOrder ?? (index + 1) * 10),
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
