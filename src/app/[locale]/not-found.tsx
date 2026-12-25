"use client";

import GridShape from "@/components/common/grid-shape";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  return (
    <div className="relative z-1 flex min-h-screen flex-col items-center justify-center overflow-hidden p-6">
      <GridShape />
      <div className="mx-auto w-full max-w-lg text-center">
        <h1 className="mb-4 text-4xl font-bold text-gray-800 dark:text-white/90">
          صفحه پیدا نشد
        </h1>
        <p className="mb-8 text-base text-gray-500 dark:text-gray-400">
          صفحه‌ای که دنبال آن هستید وجود ندارد یا جابه‌جا شده است.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-3.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/3"
        >
          بازگشت به داشبورد
        </Link>
      </div>
    </div>
  );
}
