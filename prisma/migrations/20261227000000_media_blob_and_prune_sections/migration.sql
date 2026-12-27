-- Store uploaded media bytes in Postgres so uploads work on read-only/serverless hosts.
CREATE TABLE "MediaBlob" (
    "mediaId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    CONSTRAINT "MediaBlob_pkey" PRIMARY KEY ("mediaId")
);

ALTER TABLE "MediaBlob" ADD CONSTRAINT "MediaBlob_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Keep only the content sections exposed by the admin panel.
DELETE FROM "ContentSection"
WHERE "key" NOT IN (
    'brand.global',
    'home.hero',
    'home.services',
    'home.timeline',
    'about.page',
    'home.why-us',
    'products.taxonomy',
    'products.fallback',
    'portfolio.page',
    'blog.page',
    'certifications.page',
    'capabilities.page',
    'contact.page'
);

-- "Why us" belongs to the About page now.
UPDATE "ContentSection" SET "page" = 'about' WHERE "key" = 'home.why-us';
