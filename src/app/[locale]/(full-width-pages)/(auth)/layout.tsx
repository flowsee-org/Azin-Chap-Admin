import Image from "next/image";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-1 bg-white dark:bg-gray-900">
      <div className="flex min-h-screen w-full flex-col justify-center lg:flex-row">
        <div className="flex flex-1 flex-col justify-center p-6 sm:p-10">{children}</div>

        <div className="relative hidden items-center justify-center bg-brand-950 lg:grid lg:w-1/2 dark:bg-white/5">
          <div className="z-1 flex h-full items-center justify-center p-10">
            <div className="flex max-w-xs flex-col items-center">
              <Image
                width={220}
                height={56}
                src="/images/logo-aca-white.svg"
                alt="آذین چاپ البرز"
                className="mb-6"
                style={{ width: "auto", height: "auto" }}
              />
              <p className="text-center text-sm leading-7 text-gray-300 dark:text-gray-400">
                پنل مدیریت محتوای وب‌سایت آذین چاپ البرز؛ محصولات، مقالات و
                بخش‌های سایت را از یک محل مدیریت کنید.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
