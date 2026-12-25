'use client';

import { Newspaper } from 'lucide-react';
import { CategoryManager } from '@/components/admin/CategoryManager';

export default function ArticleCategoriesPage() {
  return (
    <CategoryManager
      kind="article"
      title="دسته‌بندی مقالات"
      description="دسته‌بندی‌های مقالات وب‌سایت را مدیریت کنید و برای هر دسته توضیح فارسی و انگلیسی بنویسید."
      icon={<Newspaper className="size-6" />}
    />
  );
}
