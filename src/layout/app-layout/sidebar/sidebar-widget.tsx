export default function SidebarWidget() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://azin-chap-newui.vercel.app";

  return (
    <div className="mx-auto rounded-2xl bg-gray-50 px-4 py-5 text-center dark:bg-white/3">
      <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">
        وب‌سایت آذین چاپ
      </h3>
      <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
        محتوای این پنل مستقیماً در وب‌سایت عمومی نمایش داده می‌شود.
      </p>
      <a
        href={siteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center rounded-lg bg-brand-500 p-3 text-sm font-medium text-white hover:bg-brand-600"
      >
        مشاهده وب‌سایت
      </a>
    </div>
  );
}
