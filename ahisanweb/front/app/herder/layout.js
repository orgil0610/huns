'use client';
import Shell from '@/components/Shell';
import { Loading } from '@/components/ui';
import { useRequireRole } from '@/lib/auth';

const LINKS = [['/herder', 'Нүүр'], ['/herder/livestock', 'Миний мал'], ['/herder/health', 'Эрүүл мэнд'],
  ['/herder/products', 'Бүтээгдэхүүн'], ['/herder/orders', 'Захиалга'], ['/herder/insights', 'Тайлан'], ['/herder/profile', 'Профайл']];

export default function HerderLayout({ children }) {
  const user = useRequireRole('herder');
  if (!user) return <div className="wrap page"><Loading /></div>;
  return <Shell theme="herder" root="/herder" links={LINKS}>{children}</Shell>;
}
