import { ContentPageEditor } from '@/components/admin/ContentPageEditor';

export default async function ContentPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  return <ContentPageEditor page={page} />;
}
