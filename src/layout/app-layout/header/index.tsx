"use client";

import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { Link } from "@/i18n/navigation";
import { MenuTwoIcon, XIcon } from "@/icons";
import ThemeToggleButton from "@/layout/header/theme-toggler";
import UserDropdown from "@/layout/header/user-dropdown";
import Image from "next/image";

export default function AppHeader() {
  const { openMobile, toggleSidebar } = useSidebar();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://azin-chap-newui.vercel.app";

  return (
    <header className="sticky top-0 z-50 flex w-full shrink-0 border-gray-200 bg-white xl:border-b dark:border-gray-800 dark:bg-gray-900">
      <div className="flex w-full items-center justify-between gap-2 px-3 py-3 sm:gap-4 xl:px-6 xl:py-4">
        <div className="flex items-center gap-2 sm:gap-4">
          <Button
            variant="outline"
            size="icon"
            className="text-gray-500 lg:size-11 dark:text-gray-400"
            onClick={toggleSidebar}
            aria-label="باز و بسته کردن منو"
          >
            {openMobile ? (
              <XIcon className="size-6" />
            ) : (
              <MenuTwoIcon className="size-auto! rtl:-scale-x-100" />
            )}
          </Button>

          <Link href="/" className="xl:hidden">
            <Image
              width={154}
              height={32}
              className="dark:hidden"
              src="/images/logo-aca.svg"
              alt="آذین چاپ البرز"
            />
            <Image
              width={154}
              height={32}
              className="hidden dark:block"
              src="/images/logo-aca-white.svg"
              alt="آذین چاپ البرز"
            />
          </Link>

          <a
            href={siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-sm font-medium text-gray-600 transition-colors hover:text-brand-600 xl:block dark:text-gray-300 dark:hover:text-brand-400"
          >
            مشاهده وب‌سایت
          </a>
        </div>

        <div className="flex items-center gap-2 2xsm:gap-3">
          <ThemeToggleButton />
          <UserDropdown />
        </div>
      </div>
    </header>
  );
}
