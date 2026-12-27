/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Idempotent seed for the Azin Chap CMS.
 *
 * Sources of truth are the verified bilingual content files of the public
 * website (src/data/siteData.ts, services.ts, navigation.ts). The seed is
 * additive: it never overwrites existing edited content sections or entities
 * (use `--force-data` to reset section bodies to the website defaults).
 *
 * Run:  npx sucrase-node prisma/seed.ts
 */
import { PrismaClient } from '@prisma/client';
import sourceData from './source-data.json';
const { siteData, CORE_SERVICES, CONTACT_INFO, NAV_ITEMS, SITE_COPY } = sourceData as any;
import { SECTION_DEFS } from '../src/lib/sections-registry';

const prisma = new PrismaClient();
const FORCE_DATA = process.argv.includes('--force-data');

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));

function pickFragment(lang: 'fa' | 'en', keys: string[]): Record<string, unknown> {
  const source = siteData[lang] as unknown as Record<string, unknown>;
  const fragment: Record<string, unknown> = {};
  for (const key of keys) {
    if (source[key] !== undefined) fragment[key] = clone(source[key]);
  }
  return fragment;
}

function sectionFragments(key: string): { fa: Record<string, unknown>; en: Record<string, unknown> } {
  const def = SECTION_DEFS.find((item) => item.key === key);
  if (!def) throw new Error(`Unknown section key: ${key}`);

  const fragments = {
    fa: pickFragment('fa', def.siteDataKeys),
    en: pickFragment('en', def.siteDataKeys),
  };

  if (key === 'brand.global') {
    for (const lang of ['fa', 'en'] as const) {
      fragments[lang].modal = clone(siteData[lang].modal);
      fragments[lang].contactInfo = {
        email: CONTACT_INFO.email,
        factoryPhoneDisplay: lang === 'fa' ? CONTACT_INFO.factoryPhoneDisplayFa : CONTACT_INFO.factoryPhoneDisplayEn,
        factoryTel: CONTACT_INFO.factoryTel,
        factoryFaxDisplay: lang === 'fa' ? CONTACT_INFO.factoryFaxDisplayFa : CONTACT_INFO.factoryFaxDisplayEn,
        tehranPhoneDisplay: lang === 'fa' ? CONTACT_INFO.tehranPhoneDisplayFa : CONTACT_INFO.tehranPhoneDisplayEn,
        tehranTel: CONTACT_INFO.tehranTel,
        salesMobile1: CONTACT_INFO.salesMobile1,
        salesMobile2: CONTACT_INFO.salesMobile2,
        mobileTel1: CONTACT_INFO.mobileTel1,
        mobileTel2: CONTACT_INFO.mobileTel2,
        whatsapp: CONTACT_INFO.whatsapp,
        mapLinks: clone(CONTACT_INFO.mapLinks),
      };
    }
  }

  if (key === 'navigation') {
    const items = NAV_ITEMS.map((item, index) => ({
      id: item.id,
      href: item.href,
      labelFa: item.labelFa,
      labelEn: item.labelEn,
      fullLabelFa: item.fullLabelFa,
      fullLabelEn: item.fullLabelEn,
      visible: true,
      sortOrder: (index + 1) * 10,
    }));
    fragments.fa.navigation = { items };
    fragments.en.navigation = { items: clone(items) };
  }

  if (key === 'layout.footer') {
    for (const lang of ['fa', 'en'] as const) {
      const footer = fragments[lang].footer as Record<string, unknown>;
      fragments[lang].footer = {
        ...footer,
        copyright: SITE_COPY[lang].footer.copyright,
        langButton: SITE_COPY[lang].footer.langButton,
      };
    }
  }

  if (key === 'site.seo') {
    fragments.fa.seo = {
      titleFa: 'آذین چاپ البرز | چاپ روتوگراور و بسته‌بندی انعطاف‌پذیر',
      titleEn: 'Azin Chap Alborz | Rotogravure Printing & Flexible Packaging',
      descriptionFa: siteData.fa.hero.subtitle,
      descriptionEn: siteData.en.hero.subtitle,
      ogImage: siteData.fa.hero.image,
      robots: 'index,follow',
    };
    fragments.en.seo = clone(fragments.fa.seo);
  }

  return fragments;
}

async function ensureSeedMedia(publicUrl: string | undefined | null): Promise<{ id: string; publicUrl: string } | null> {
  if (!publicUrl) return null;
  const clean = publicUrl.trim();
  if (!clean) return null;
  const storageKey = `seed:${clean}`;
  const existing = await prisma.media.findUnique({
    where: { storageProvider_storageKey: { storageProvider: 'seed', storageKey } },
    select: { id: true, publicUrl: true },
  });
  if (existing) return { id: existing.id, publicUrl: existing.publicUrl || clean };
  const extension = clean.split('?')[0].split('.').pop()?.toLowerCase() || '';
  const mime =
    extension === 'png' ? 'image/png'
      : extension === 'webp' ? 'image/webp'
        : extension === 'avif' ? 'image/avif'
          : extension === 'svg' ? 'image/svg+xml'
            : extension === 'pdf' ? 'application/pdf'
              : 'image/jpeg';
  const created = await prisma.media.create({
    data: {
      type: extension === 'pdf' ? 'DOCUMENT' : 'IMAGE',
      storageProvider: 'seed',
      storageKey,
      publicUrl: clean,
      originalName: clean.split('/').pop() || storageKey,
      mimeType: mime,
    },
    select: { id: true, publicUrl: true },
  });
  return { id: created.id, publicUrl: created.publicUrl || clean };
}

async function seedSections() {
  let created = 0;
  let updated = 0;
  for (const def of SECTION_DEFS) {
    const fragments = sectionFragments(def.key);
    const existing = await prisma.contentSection.findUnique({ where: { key: def.key }, select: { id: true } });
    if (!existing) {
      await prisma.contentSection.create({
        data: {
          key: def.key,
          page: def.page,
          groupFa: def.groupFa,
          groupEn: def.groupEn,
          labelFa: def.labelFa,
          labelEn: def.labelEn,
          descriptionFa: def.descriptionFa,
          descriptionEn: def.descriptionEn,
          icon: def.icon,
          sortOrder: def.sortOrder,
          active: true,
          dataFa: fragments.fa,
          dataEn: fragments.en,
          revisions: {
            create: { action: 'SEED', dataFa: fragments.fa, dataEn: fragments.en },
          },
        },
      });
      created += 1;
    } else {
      await prisma.contentSection.update({
        where: { key: def.key },
        data: {
          page: def.page,
          groupFa: def.groupFa,
          groupEn: def.groupEn,
          labelFa: def.labelFa,
          labelEn: def.labelEn,
          descriptionFa: def.descriptionFa,
          descriptionEn: def.descriptionEn,
          icon: def.icon,
          sortOrder: def.sortOrder,
          ...(FORCE_DATA ? { dataFa: fragments.fa, dataEn: fragments.en } : {}),
        },
      });
      updated += 1;
    }
  }
  console.log(`[seed] sections: ${created} created, ${updated} kept/updated${FORCE_DATA ? ' (data reset)' : ''}`);
}

async function seedCompany() {
  const count = await prisma.company.count();
  if (count > 0) {
    console.log('[seed] company: existing kept');
    return;
  }
  const logo = await ensureSeedMedia(siteData.fa.brandLogo);
  const aboutFa = siteData.fa.about;
  const aboutEn = siteData.en.about;
  const missionFa = aboutFa.missionCards.map((card) => `${card.title}: ${card.description}`).join(' | ');
  const missionEn = aboutEn.missionCards.map((card) => `${card.title}: ${card.description}`).join(' | ');
  const visionFa = aboutFa.missionCards[1]?.description || aboutFa.missionCards[0]?.description || '';
  const visionEn = aboutEn.missionCards[1]?.description || aboutEn.missionCards[0]?.description || '';

  await prisma.company.create({
    data: {
      brandName: SITE_COPY.fa.brandName,
      legalName: 'شرکت صنایع بسته‌بندی آذین چاپ البرز',
      websiteUrl: null,
      foundedYear: 2004,
      logoId: logo?.id || null,
      translations: {
        create: [
          {
            locale: 'fa',
            tagline: siteData.fa.brandSub,
            aboutShort: siteData.fa.footer.description,
            aboutLong: aboutFa.storyParagraphs.join('\n\n'),
            mission: missionFa,
            vision: visionFa,
          },
          {
            locale: 'en',
            tagline: siteData.en.brandSub,
            aboutShort: siteData.en.footer.description,
            aboutLong: aboutEn.storyParagraphs.join('\n\n'),
            mission: missionEn,
            vision: visionEn,
          },
        ],
      },
      contacts: {
        create: [
          { type: 'phone', label: 'کارخانه', value: CONTACT_INFO.factoryPhoneDisplayFa, isPrimary: true, isPublic: true, sortOrder: 1 },
          { type: 'phone', label: 'دفتر تهران', value: CONTACT_INFO.tehranPhoneDisplayFa, isPublic: true, sortOrder: 2 },
          { type: 'mobile', label: 'فروش ۱', value: CONTACT_INFO.salesMobile1, isPublic: true, sortOrder: 3 },
          { type: 'mobile', label: 'فروش ۲', value: CONTACT_INFO.salesMobile2, isPublic: true, sortOrder: 4 },
          { type: 'email', label: 'ایمیل', value: CONTACT_INFO.email, isPrimary: true, isPublic: true, sortOrder: 5 },
          { type: 'whatsapp', label: 'واتساپ', value: CONTACT_INFO.whatsapp, isPublic: true, sortOrder: 6 },
        ],
      },
      addresses: {
        create: [
          {
            kind: 'factory',
            label: 'کارخانه',
            addressFa: siteData.fa.contact.addressValue,
            addressEn: siteData.en.contact.addressValue,
            city: 'Qazvin',
            region: 'Qazvin',
            country: 'Iran',
            postalCode: '34451-8156',
            mapUrl: CONTACT_INFO.mapLinks.google,
            isPublic: true,
          },
        ],
      },
      metrics: {
        create: aboutFa.stats.map((stat, index) => ({
          key: `stat-${index + 1}`,
          value: 0,
          labelFa: `${stat.value} — ${stat.label}`,
          labelEn: `${aboutEn.stats[index]?.value || stat.value} — ${aboutEn.stats[index]?.label || stat.label}`,
          sortOrder: index + 1,
          visible: true,
        })),
      },
    },
  });
  console.log('[seed] company: created');
}

async function seedServices() {
  let created = 0;
  let updated = 0;
  const itemsFa = siteData.fa.services.items;
  const itemsEn = siteData.en.services.items;
  for (let index = 0; index < itemsFa.length; index += 1) {
    const faItem = itemsFa[index];
    const enItem = itemsEn.find((item) => item.id === faItem.id) || itemsEn[index] || faItem;
    const core = CORE_SERVICES.find((item) => item.id === faItem.id);
    const gallery = core?.gallery || [core?.image || ''];
    const cover = await ensureSeedMedia(gallery[0] || core?.image);
    const imageRecords: Array<{ id: string }> = [];
    for (const [imageIndex, imageUrl] of gallery.entries()) {
      const media = await ensureSeedMedia(imageUrl);
      if (media && !imageRecords.some((entry) => entry.id === media.id)) {
        imageRecords.push({ id: media.id });
        void imageIndex;
      }
    }

    const existing = await prisma.service.findUnique({ where: { slug: faItem.id }, select: { id: true } });
    if (existing) {
      // Preserve admin edits; only fill empty new columns on legacy rows.
      await prisma.service.update({
        where: { id: existing.id },
        data: { code: faItem.code || null, iconName: core?.icon || undefined },
      });
      updated += 1;
      continue;
    }

    await prisma.service.create({
      data: {
        slug: faItem.id,
        code: faItem.code,
        status: 'PUBLISHED',
        featured: index < 4,
        sortOrder: (index + 1) * 10,
        iconName: core?.icon || null,
        coverId: cover?.id || null,
        publishedAt: new Date(),
        texts: {
          create: [
            {
              locale: 'fa',
              title: faItem.title,
              summary: faItem.subtitle,
              description: faItem.description,
              specs: clone(faItem.specs),
            },
            {
              locale: 'en',
              title: enItem.title,
              summary: enItem.subtitle,
              description: enItem.description,
              specs: clone(enItem.specs),
            },
          ],
        },
        ...(imageRecords.length
          ? { images: { create: imageRecords.map((media, imageIndex) => ({ mediaId: media.id, sortOrder: imageIndex })) } }
          : {}),
      },
    });
    created += 1;
  }
  console.log(`[seed] services: ${created} created, ${updated} kept`);
}

async function seedMachines() {
  let created = 0;
  let updated = 0;
  const linesFa = siteData.fa.capabilities.lines;
  const linesEn = siteData.en.capabilities.lines;
  for (let index = 0; index < linesFa.length; index += 1) {
    const faLine = linesFa[index];
    const enLine = linesEn.find((line) => line.id === faLine.id) || linesEn[index] || faLine;
    const existing = await prisma.machine.findUnique({ where: { slug: faLine.id }, select: { id: true } });
    if (existing) {
      await prisma.machine.update({ where: { id: existing.id }, data: { model: faLine.code || undefined } });
      updated += 1;
      continue;
    }
    await prisma.machine.create({
      data: {
        slug: faLine.id,
        model: faLine.code || null,
        type: 'OTHER',
        active: true,
        sortOrder: (index + 1) * 10,
        texts: {
          create: [
            {
              locale: 'fa',
              name: faLine.title,
              speed: faLine.subtitle,
              description: faLine.description,
              code: faLine.code,
              category: faLine.category,
              subtitle: faLine.subtitle,
              specs: clone(faLine.specs),
            },
            {
              locale: 'en',
              name: enLine.title,
              speed: enLine.subtitle,
              description: enLine.description,
              code: enLine.code,
              category: enLine.category,
              subtitle: enLine.subtitle,
              specs: clone(enLine.specs),
            },
          ],
        },
      },
    });
    created += 1;
  }
  console.log(`[seed] machines: ${created} created, ${updated} kept`);
}

async function seedPortfolio() {
  let created = 0;
  let updated = 0;
  const projectsFa = siteData.fa.projects.items;
  const projectsEn = siteData.en.projects.items;
  for (let index = 0; index < projectsFa.length; index += 1) {
    const faProject = projectsFa[index];
    const enProject = projectsEn.find((item) => item.slug === faProject.slug) || projectsEn[index] || faProject;
    const linkedProduct = faProject.productSlug
      ? await prisma.product.findUnique({ where: { slug: faProject.productSlug }, select: { id: true } })
      : null;
    const productId = linkedProduct?.id || null;
    const existing = await prisma.portfolioProject.findUnique({
      where: { slug: faProject.slug },
      select: { id: true, productId: true },
    });
    if (existing) {
      if (productId && existing.productId !== productId) {
        await prisma.portfolioProject.update({ where: { id: existing.id }, data: { productId } });
      }
      updated += 1;
      continue;
    }
    const gallery = (faProject.gallery && faProject.gallery.length ? faProject.gallery : [faProject.image]).filter(Boolean);
    const cover = await ensureSeedMedia(faProject.image || gallery[0]);
    const imageRecords: Array<{ id: string }> = [];
    for (const imageUrl of gallery) {
      const media = await ensureSeedMedia(imageUrl);
      if (media && !imageRecords.some((entry) => entry.id === media.id)) imageRecords.push({ id: media.id });
    }
    await prisma.portfolioProject.create({
      data: {
        slug: faProject.slug,
        productId,
        status: 'PUBLISHED',
        featured: Boolean(faProject.featured),
        sortOrder: (index + 1) * 10,
        coverId: cover?.id || null,
        publishedAt: new Date(),
        texts: {
          create: [
            {
              locale: 'fa',
              title: faProject.title,
              summary: faProject.summary,
              description: faProject.content || faProject.summary,
              industry: faProject.category,
              material: faProject.material,
              clientName: faProject.client,
            },
            {
              locale: 'en',
              title: enProject.title,
              summary: enProject.summary,
              description: enProject.content || enProject.summary,
              industry: enProject.category,
              material: enProject.material,
              clientName: enProject.client,
            },
          ],
        },
        ...(imageRecords.length
          ? { images: { create: imageRecords.map((media, imageIndex) => ({ mediaId: media.id, sortOrder: imageIndex })) } }
          : {}),
      },
    });
    created += 1;
  }
  console.log(`[seed] portfolio: ${created} created, ${updated} kept`);
}

async function seedCertifications() {
  let created = 0;
  let updated = 0;
  const itemsFa = siteData.fa.certificates.items;
  const itemsEn = siteData.en.certificates.items;
  for (let index = 0; index < itemsFa.length; index += 1) {
    const faItem = itemsFa[index];
    const enItem = itemsEn.find((item) => item.code === faItem.code) || itemsEn[index] || faItem;
    const existing = await prisma.certification.findFirst({
      where: { code: faItem.code, texts: { some: { locale: 'fa', title: faItem.title } } },
      select: { id: true },
    });
    if (existing) {
      updated += 1;
      continue;
    }
    const document = await ensureSeedMedia(faItem.image);
    await prisma.certification.create({
      data: {
        code: faItem.code,
        active: true,
        sortOrder: (index + 1) * 10,
        documentId: document?.id || null,
        texts: {
          create: [
            {
              locale: 'fa',
              title: faItem.title,
              issuer: faItem.issuer,
              description: faItem.scope,
              status: faItem.status,
              scope: faItem.scope,
            },
            {
              locale: 'en',
              title: enItem.title,
              issuer: enItem.issuer,
              description: enItem.scope,
              status: enItem.status,
              scope: enItem.scope,
            },
          ],
        },
      },
    });
    created += 1;
  }
  console.log(`[seed] certifications: ${created} created, ${updated} kept`);
}

async function seedTestimonials() {
  let created = 0;
  let updated = 0;
  const itemsFa = siteData.fa.testimonials.items;
  const itemsEn = siteData.en.testimonials.items;
  for (let index = 0; index < itemsFa.length; index += 1) {
    const faItem = itemsFa[index];
    const enItem = itemsEn.find((item) => item.id === faItem.id) || itemsEn[index] || faItem;
    const existing = await prisma.testimonial.findFirst({
      where: { authorName: faItem.name },
      select: { id: true },
    });
    if (existing) {
      updated += 1;
      continue;
    }
    let client = faItem.company
      ? await prisma.client.findFirst({ where: { name: faItem.company }, select: { id: true } })
      : null;
    if (!client && faItem.company) {
      const createdClient = await prisma.client.create({
        data: {
          name: faItem.company,
          active: false,
          featured: false,
          sortOrder: 900 + index,
        },
        select: { id: true },
      });
      client = createdClient;
    }
    await prisma.testimonial.create({
      data: {
        authorName: faItem.name,
        authorTitleFa: faItem.role,
        authorTitleEn: enItem.role,
        featured: true,
        published: true,
        sortOrder: (index + 1) * 10,
        clientId: client?.id || null,
        texts: {
          create: [
            { locale: 'fa', quote: faItem.quote },
            { locale: 'en', quote: enItem.quote },
          ],
        },
      },
    });
    created += 1;
  }
  console.log(`[seed] testimonials: ${created} created, ${updated} kept`);
}

async function fillProductSpecCodes() {
  let updated = 0;
  for (const product of siteData.fa.products.items) {
    const row = await prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true, specCode: true } });
    if (row && !row.specCode) {
      await prisma.product.update({ where: { id: row.id }, data: { specCode: product.specCode } });
      updated += 1;
    }
  }
  console.log(`[seed] product spec codes filled: ${updated}`);
}

async function main() {
  await seedSections();
  await seedCompany();
  await seedServices();
  await seedMachines();
  await seedPortfolio();
  await seedCertifications();
  await seedTestimonials();
  await fillProductSpecCodes();
  const counts = {
    sections: await prisma.contentSection.count(),
    services: await prisma.service.count(),
    machines: await prisma.machine.count(),
    projects: await prisma.portfolioProject.count(),
    certifications: await prisma.certification.count(),
    testimonials: await prisma.testimonial.count(),
    companies: await prisma.company.count(),
    products: await prisma.product.count(),
    articles: await prisma.article.count(),
    clients: await prisma.client.count(),
  };
  console.log('[seed] done', counts);
}

main()
  .catch((error) => {
    console.error('[seed] failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
