import {
  BookOpen,
  Boxes,
  BriefcaseBusiness,
  Building2,
  FileStack,
  Inbox,
  LayoutDashboard,
  Layers,
  Newspaper,
  Settings2,
} from "lucide-react";
import type { NavItem } from "./types";

export const navItems: NavItem[] = [
  {
    icon: <LayoutDashboard className="size-6" />,
    key: "dashboard",
    path: "/",
  },
  {
    icon: <Inbox className="size-6" />,
    key: "inquiries",
    path: "/inquiries",
  },
  {
    icon: <Layers className="size-6" />,
    key: "content",
    subItems: [
      { key: "contentGlobal", path: "/content/global" },
      { key: "contentHome", path: "/content/home" },
      { key: "contentAbout", path: "/content/about" },
      { key: "contentProducts", path: "/content/products" },
      { key: "contentPortfolio", path: "/content/portfolio" },
      { key: "contentBlog", path: "/content/blog" },
      { key: "contentCertifications", path: "/content/certifications" },
      { key: "contentCapabilities", path: "/content/capabilities" },
      { key: "contentContact", path: "/content/contact" },
    ],
  },
  {
    icon: <Boxes className="size-6" />,
    key: "catalog",
    subItems: [
      { key: "products", path: "/products" },
      { key: "productCategories", path: "/product-categories" },
      { key: "finishingOptions", path: "/finishing-options" },
      { key: "services", path: "/services" },
      { key: "machines", path: "/machines" },
    ],
  },
  {
    icon: <BriefcaseBusiness className="size-6" />,
    key: "portfolioGroup",
    subItems: [
      { key: "portfolio", path: "/portfolio" },
      { key: "clients", path: "/clients" },
      { key: "certifications", path: "/certifications" },
      { key: "testimonials", path: "/testimonials" },
    ],
  },
  {
    icon: <BookOpen className="size-6" />,
    key: "blogGroup",
    subItems: [
      { key: "articles", path: "/articles" },
      { key: "articleCategories", path: "/article-categories" },
    ],
  },
  {
    icon: <Building2 className="size-6" />,
    key: "companyGroup",
    subItems: [
      { key: "company", path: "/company" },
      { key: "siteContent", path: "/site-content" },
      { key: "media", path: "/media" },
    ],
  },
  {
    icon: <Settings2 className="size-6" />,
    key: "settingsGroup",
    subItems: [
      { key: "users", path: "/users" },
      { key: "account", path: "/account" },
    ],
  },
];

export const othersItems: NavItem[] = [];

export const supportItems: NavItem[] = [];
