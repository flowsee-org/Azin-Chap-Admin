'use client';

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { BASE_PATH, resolveAssetUrl } from "@/lib/assets";
import { INQUIRY_STATUS_LABEL, faNumber, formatDateTimeFa } from "@/lib/admin-format";
import {
  ArrowLeft,
  BookOpen,
  Boxes,
  BriefcaseBusiness,
  Building2,
  Cog,
  FileStack,
  Image as ImageIcon,
  Inbox,
  Layers,
  LoaderCircle,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";

type Inquiry = {
  id: string;
  trackingCode: string;
  fullName: string;
  status: string;
  submittedAt: string;
};

type Product = Record<string, any>;

type StatDef = {
  key: string;
  label: string;
  href: string;
  icon: typeof Boxes;
  url: string;
};

const STAT_DEFS: StatDef[] = [
  { key: "inquiries", label: "درخواست‌های استعلام", href: "/inquiries", icon: Inbox, url: "/api/admin/inquiries" },
  { key: "products", label: "محصولات", href: "/products", icon: Boxes, url: "/api/admin/content?type=products" },
  { key: "articles", label: "مقالات", href: "/articles", icon: BookOpen, url: "/api/admin/content?type=articles" },
  { key: "services", label: "خدمات", href: "/services", icon: Wrench, url: "/api/admin/services" },
  { key: "machines", label: "دستگاه‌ها", href: "/machines", icon: Cog, url: "/api/admin/machines" },
  { key: "portfolio", label: "نمونه‌کارها", href: "/portfolio", icon: BriefcaseBusiness, url: "/api/admin/portfolio" },
  { key: "clients", label: "مشتریان", href: "/clients", icon: Users, url: "/api/admin/content?type=clients" },
  { key: "media", label: "رسانه‌ها", href: "/media", icon: ImageIcon, url: "/api/admin/media" },
];

const QUICK_LINKS = [
  { label: "محتوای سراسری سایت", description: "برند، لوگو، دکمه‌ها و لینک‌های مشترک همه صفحات", href: "/content/global/brand", icon: Layers },
  { label: "محتوای صفحه اصلی", description: "بخش‌های صفحه خانه", href: "/content/home/hero", icon: FileStack },
  { label: "اطلاعات شرکت", description: "تماس، نشانی، ساعات کاری و آمار شرکت", href: "/company", icon: Building2 },
  { label: "کتابخانه رسانه", description: "تصاویر، اسناد و فایل‌های سایت", href: "/media", icon: ImageIcon },
  { label: "کاربران پنل", description: "حساب‌های مدیران و نقش‌های دسترسی", href: "/users", icon: Users },
  { label: "حساب کاربری من", description: "ایمیل ورود و رمز عبور شما", href: "/account", icon: ShieldCheck },
];

const INQUIRY_BADGE: Record<string, "info" | "warning" | "success" | "gray"> = {
  NEW: "info",
  REVIEWED: "warning",
  CONTACTED: "success",
  CLOSED: "gray",
  SPAM: "gray",
};

async function fetchJson(url: string): Promise<Record<string, any>> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    return await res.json().catch(() => ({}));
  } catch {
    return {};
  }
}

export default function DashboardPage() {
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [newInquiries, setNewInquiries] = useState(0);
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const datas = await Promise.all(STAT_DEFS.map((def) => fetchJson(`${BASE_PATH}${def.url}`)));
      if (!active) return;
      const next: Record<string, number | null> = {};
      STAT_DEFS.forEach((def, index) => {
        const data = datas[index];
        if (def.key === "inquiries") {
          next[def.key] = Number(data.totalCount || (Array.isArray(data.items) ? data.items.length : 0));
          setNewInquiries(Number(data.counts?.NEW || 0));
          setRecentInquiries((data.items || []).slice(0, 5));
        } else {
          next[def.key] = Array.isArray(data.items) ? data.items.length : 0;
          if (def.key === "products") setRecentProducts((data.items || []).slice(0, 5));
        }
      });
      setCounts(next);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">نمای کلی</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          مدیریت محتوای وب‌سایت آذین چاپ البرز از یک پنل واحد
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_DEFS.map((stat) => {
          const value = counts[stat.key] ?? null;
          const isNewInquiries = stat.key === "inquiries" && newInquiries > 0;
          return (
            <Link key={stat.key} href={stat.href}>
              <Card className="h-full transition-colors hover:border-brand-300 dark:hover:border-brand-500/40">
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                      <p className="mt-1 text-2xl font-semibold text-gray-800 dark:text-white/90">
                        {loading ? (
                          <LoaderCircle className="inline h-5 w-5 animate-spin text-gray-400" />
                        ) : (
                          value === null ? "—" : faNumber(value)
                        )}
                      </p>
                      {isNewInquiries ? (
                        <p className="mt-1 text-xs font-medium text-brand-600 dark:text-brand-400">
                          {faNumber(newInquiries)} درخواست جدید در انتظار بررسی است.
                        </p>
                      ) : null}
                    </div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                      <stat.icon className="size-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>دسترسی سریع</CardTitle>
          <CardDescription>بخش‌های پرکاربرد پنل را از اینجا سریع‌تر پیدا می‌کنید.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {QUICK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-start gap-3 rounded-xl border border-gray-200 p-3.5 transition-colors hover:border-brand-300 hover:bg-gray-50 dark:border-gray-800 dark:hover:border-brand-500/40 dark:hover:bg-white/3"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                  <link.icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-gray-800 dark:text-white/90">{link.label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-gray-500 dark:text-gray-400">{link.description}</span>
                </span>
                <ArrowLeft className="mt-1 size-4 shrink-0 text-gray-300 transition-transform group-hover:-translate-x-0.5 group-hover:text-brand-500 dark:text-gray-600" />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>آخرین درخواست‌های استعلام</CardTitle>
                <CardDescription>
                  {faNumber(newInquiries)} درخواست جدید در انتظار بررسی است.
                </CardDescription>
              </div>
              <Link href="/inquiries" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
                مشاهده همه
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid h-40 place-items-center">
                <LoaderCircle className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : recentInquiries.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">درخواستی ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                {recentInquiries.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-800 dark:text-white/90">
                        {item.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        <span dir="ltr">{item.trackingCode}</span> · {formatDateTimeFa(item.submittedAt)}
                      </p>
                    </div>
                    <Badge color={INQUIRY_BADGE[item.status] || "gray"} size="sm">
                      {INQUIRY_STATUS_LABEL[item.status] || item.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>آخرین محصولات</CardTitle>
                <CardDescription>محصولات کاتالوگ آذین چاپ</CardDescription>
              </div>
              <Link href="/products" className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
                مشاهده همه
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid h-40 place-items-center">
                <LoaderCircle className="h-6 w-6 animate-spin text-brand-500" />
              </div>
            ) : recentProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">محصولی ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                {recentProducts.map((item: Product) => {
                  const fa = item.texts?.find((t: any) => t.locale === "fa");
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/3">
                        {item.cover?.publicUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveAssetUrl(item.cover.publicUrl)}
                            alt={fa?.title || ""}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="grid h-full place-items-center text-gray-400">
                            <Boxes className="size-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-800 dark:text-white/90">
                          {fa?.title || "بدون عنوان"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-gray-400" dir="ltr">
                          {item.slug || "—"}
                        </p>
                      </div>
                      <Badge color={item.status === "PUBLISHED" ? "success" : "warning"} size="sm">
                        {item.status === "PUBLISHED" ? "منتشر شده" : "پیش‌نویس"}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
