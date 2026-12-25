import { BookOpen, Boxes, Inbox, Layers, LayoutDashboard } from "lucide-react";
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
    icon: <Boxes className="size-6" />,
    key: "products",
    path: "/products",
  },
  {
    icon: <BookOpen className="size-6" />,
    key: "articles",
    path: "/articles",
  },
  {
    icon: <Layers className="size-6" />,
    key: "sections",
    path: "/sections",
  },
];

export const othersItems: NavItem[] = [];

export const supportItems: NavItem[] = [];
