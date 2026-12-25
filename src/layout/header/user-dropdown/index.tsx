"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { ChevronDownIcon, LogOutIcon } from "@/icons";
import { cn, getInitials } from "@/utils";
import { ExternalLink, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";

type SessionUser = { name?: string | null; email?: string | null } | null;

export default function UserDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<SessionUser>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active) setUser(data.user ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const displayName = user?.name || "مدیر سیستم";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://azin-chap-newui.vercel.app";

  const signOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger className="dropdown-toggle flex items-center text-gray-700 dark:text-gray-400">
        <span className="me-3 grid h-11 w-11 place-items-center rounded-lg bg-brand-500 text-sm font-bold text-white">
          {getInitials(displayName)}
        </span>
        <span className="me-1 block text-sm font-medium">{displayName}</span>
        <ChevronDownIcon
          className={cn(
            "size-5 text-gray-500 duration-200 dark:text-gray-400",
            isOpen ? "rotate-180" : "rotate-0",
          )}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={12} className="w-65 p-3">
        <div className="px-3 py-2">
          <span className="block text-sm font-medium text-gray-700 dark:text-gray-400">
            {displayName}
          </span>
          {user?.email ? (
            <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400" dir="ltr">
              {user.email}
            </span>
          ) : null}
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<Link href="/account" />}
          onClick={() => setIsOpen(false)}
        >
          <UserRound className="size-5" />
          حساب کاربری
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => {
            window.open(siteUrl, "_blank", "noopener,noreferrer");
            setIsOpen(false);
          }}
        >
          <ExternalLink className="size-6" />
          مشاهده وب‌سایت
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant="destructive" onClick={() => void signOut()}>
          <LogOutIcon />
          خروج از حساب
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
