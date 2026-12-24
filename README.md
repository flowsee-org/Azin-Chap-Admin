# Azin Chap Admin

Standalone admin panel for the Azin Chap Alborz website. It shares the same
PostgreSQL database (and Prisma schema) as the public site repository
(`flowsee-org/Azin-Chap-newui`), but is built and deployed independently.

- Panel URL: `/admin` (production: https://azin-chap-panel.vercel.app/admin)
- Login: `/admin/login`
- Health/session check: `/api/admin/session`

## Requirements

- Node.js 22+
- PostgreSQL database with the schema from `prisma/schema.prisma`

## Local development

```bash
cp .env.example .env
npm install
npm run db:deploy
npm run dev
```

Open http://localhost:3030/admin.

To create the first admin account (only when no admin exists):

```bash
curl -X POST http://localhost:3030/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -H "x-setup-key: $ADMIN_SETUP_KEY" \
  -d '{"email":"admin@example.com","name":"Admin","password":"a-strong-password"}'
```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string shared with the public site. |
| `ADMIN_SETUP_KEY` | No | Enables the one-time `/api/admin/bootstrap` endpoint. |
| `NEXT_PUBLIC_SITE_URL` | No | Public website URL for the "مشاهده وب‌سایت" link. |
| `NEXT_PUBLIC_BASE_PATH` | No | Serve the panel under a subpath on self-hosted deployments. |
| `UPLOAD_DIR` | No | Directory for local media uploads (defaults to `public/uploads`). |

## Deployment

Deployed on Vercel as the `azin-chap-admin` project at
https://azin-chap-panel.vercel.app. The build command runs `prisma generate`,
applies pending migrations on Vercel, and builds Next.js.
