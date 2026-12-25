# Azin Chap Admin

پنل مدیریت وب‌سایت آذین چاپ البرز، ساخته‌شده روی قالب TailAdmin (Next.js) با
رابط فارسی و راست‌چین. این پنل با همان دیتابیس و APIهای مدیریت وب‌سایت کار
می‌کند و به‌صورت مستقل روی Vercel deploy می‌شود.

- ورود: `/login`
- داشبورد: `/`
- درخواست‌های استعلام: `/inquiries`
- محصولات: `/products`
- مقالات: `/articles`
- بخش‌های سایت: `/sections`
- بررسی نشست: `/api/admin/session`

## توسعه محلی

```bash
cp .env.example .env.local
npm install
npx prisma generate
npm run dev
```

پنل به‌صورت محلی روی http://localhost:3000 اجرا می‌شود.

## متغیرهای محیطی

- `DATABASE_URL` — اتصال دیتابیس مشترک (در Vercel می‌تواند از
  `DATABASE_URL_POOLED`، `PRISMA_DATABASE_URL` یا `POSTGRES_URL` تأمین شود)
- `ADMIN_SETUP_KEY` — فقط برای ساخت اولین مدیر از طریق
  `POST /api/admin/bootstrap`
- `NEXT_PUBLIC_SITE_URL` — نشانی وب‌سایت عمومی برای لینک «مشاهده وب‌سایت»
  و پیش‌نمایش دارایی‌ها

## Deploy روی Vercel

- Build command به‌صورت خودکار `prisma generate` و در محیط Vercel
  `prisma migrate deploy` را اجرا می‌کند.
- فایل‌های آپلودشده در مسیر `public/uploads` ذخیره می‌شوند؛ در Vercel این
  حافظه ephemeral است (همان محدودیت پنل فعلی). برای تولید، آپلود دائمی
  نیازمند object storage است.
