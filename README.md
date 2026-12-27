# Azin Chap Admin

Admin panel for the Azin Chap Alborz website, built on the TailAdmin (Next.js) template with a Persian RTL interface. It works against the same database and admin APIs as the website and is deployed independently on Vercel.

- Login: `/login`
- Dashboard: `/`
- Quote inquiries: `/inquiries`
- Products: `/products`
- Articles: `/articles`
- Site content: `/content/global/brand` (each page and each section has its own tab + route under `/content/[page]/[section]`)
- Media library: `/media`
- Session check: `/api/admin/session`

## Local Development

```bash
cp .env.example .env.local
npm install
npx prisma generate
npm run dev
```

The panel runs locally at http://localhost:3000.

## Environment Variables

- `DATABASE_URL` — shared database connection (on Vercel it can be provided by
  `DATABASE_URL_POOLED`, `PRISMA_DATABASE_URL` or `POSTGRES_URL`)
- `ADMIN_SETUP_KEY` — only used to create the first admin via
  `POST /api/admin/bootstrap`
- `NEXT_PUBLIC_SITE_URL` — public website URL for the "View website" link
  and asset previews

## Deployment on Vercel

- The build command automatically runs `prisma generate`, and `prisma migrate deploy` in the Vercel environment.
- Uploaded files are stored in Postgres (`MediaBlob`, linked 1:1 to `Media`) and served from `/api/media/[filename]`, so uploads work on Vercel's read-only/ephemeral filesystem. Legacy files under `public/uploads` / `UPLOAD_DIR` are still served as a fallback.
- The upload API caps each file at 4 MB (Vercel request-body limit); the admin UI automatically resizes/compresses large images (max 2400px, WebP/JPEG) before uploading.
