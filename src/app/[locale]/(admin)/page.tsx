'use client';

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/assets";
import { BookOpen, Boxes, Inbox, Layers, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

type Inquiry = {
  id: string;
  trackingCode: string;
  fullName: string;
  status: string;
  submittedAt: string;
};

type Product = Record<string, any>;

const STATUS_LABELS: Record<string, string> = {
  NEW: "جدید",
  REVIEWED: "بررسی‌شده",
  CONTACTED: "تماس گرفته شد",
  CLOSED: "بسته‌شده",
  SPAM: "هرزنامه",
};

function faNumber(value: number | null) {
  return value === null ? "—" : value.toLocaleString("fa-IR");
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function DashboardPage() {
  const [sections, setSections] = useState<number | null>(null);
  const [products, setProducts] = useState<number | null>(null);
  const [articles, setArticles] = useState<number | null>(null);
  const [inquiries, setInquiries] = useState<number | null>(null);
  const [newInquiries, setNewInquiries] = useState(0);
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [sectionsRes, productsRes, articlesRes, inquiriesRes] = await Promise.all([
          fetch("/api/admin/sections", { cache: "no-store" }),
          fetch("/api/admin/content?type=products", { cache: "no-store" }),
          fetch("/api/admin/content?type=articles", { cache: "no-store" }),
          fetch("/api/admin/inquiries", { cache: "no-store" }),
        ]);
        const [sectionsData, productsData, articlesData, inquiriesData] = await Promise.all([
          sectionsRes.json().catch(() => ({})),
          productsRes.json().catch(() => ({})),
          articlesRes.json().catch(() => ({})),
          inquiriesRes.json().catch(() => ({})),
        ]);
        if (!active) return;
        setSections(Array.isArray(sectionsData.items) ? sectionsData.items.length : 0);
        const productItems: Product[] = productsData.items || [];
        const articleItems: Product[] = articlesData.items || [];
        setProducts(productItems.length);
        setArticles(articleItems.length);
        setRecentProducts(productItems.slice(0, 5));
        setInquiries(Number(inquiriesData.totalCount || 0));
        setNewInquiries(Number(inquiriesData.counts?.NEW || 0));
        setRecentInquiries((inquiriesData.items || []).slice(0, 5));
      } catch {
        if (active) {
          setSections(0);
          setProducts(0);
          setArticles(0);
          setInquiries(0);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { label: "بخش‌های محتوایی", value: sections, href: "/sections", icon: Layers },
    { label: "محصولات", value: products, href: "/products", icon: Boxes },
    { label: "مقالات", value: articles, href: "/articles", icon: BookOpen },
    { label: "درخواست‌های استعلام", value: inquiries, href: "/inquiries", icon: Inbox },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">نمای کلی</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          مدیریت محتوای وب‌سایت آذین چاپ البرز از یک پنل واحد
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="transition-colors hover:border-brand-300 dark:hover:border-brand-500/40">
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                    <p className="mt-1 text-2xl font-semibold text-gray-800 dark:text-white/90">
                      {loading ? (
                        <LoaderCircle className="inline h-5 w-5 animate-spin text-gray-400" />
                      ) : (
                        faNumber(stat.value)
                      )}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                    <stat.icon className="size-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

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
                        <span dir="ltr">{item.trackingCode}</span> · {formatDate(item.submittedAt)}
                      </p>
                    </div>
                    <Badge color={item.status === "NEW" ? "info" : "gray"} size="sm">
                      {STATUS_LABELS[item.status] || item.status}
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
