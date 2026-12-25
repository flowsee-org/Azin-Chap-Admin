'use client';

import { FolderTree } from 'lucide-react';
import { CategoryManager } from '@/components/admin/CategoryManager';

export default function ProductCategoriesPage() {
  return (
    <CategoryManager
      kind="product"
      title="دسته‌بندی محصولات"
      description="دسته‌بندی‌های کاتالوگ محصولات را مدیریت کنید. جابه‌جایی محصولات بین دسته‌ها از صفحه محصولات انجام می‌شود."
      icon={<FolderTree className="size-6" />}
    />
  );
}
