'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { useFavorites } from '@/lib/favorites';
import { Empty, Loading, ErrorBox } from '@/components/ui';
import { HerderCard, ProductCard } from '@/components/cards';

function List() {
  const { version } = useFavorites();
  const { data, error, loading, reload } = useApi(async () => ({ h: (await api.favorites()).favorites, p: (await api.favoriteProducts()).favorites }), [version]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.h.length && !data.p.length) return <Empty>Бүтээгдэхүүн эсвэл малчны зүрх дээр дарж энд хадгална.</Empty>;
  return <>
    <h2>Бүтээгдэхүүн</h2>
    {data.p.length ? <div className="grid">{data.p.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <Empty>Хадгалсан бүтээгдэхүүн алга.</Empty>}
    <h2>Малчид</h2>
    {data.h.length ? <div className="grid">{data.h.map((h) => <HerderCard key={h.id} h={h} />)}</div> : <Empty>Хадгалсан малчин алга.</Empty>}
  </>;
}
export default function Favorites() {
  const { user, ready } = useAuth();
  return <section><h1>Хадгалсан</h1>{!ready ? <Loading /> : user?.role === 'customer' ? <List /> : <Empty>Хадгалахын тулд <Link href="/login?role=customer">худалдан авагчаар нэвтэрнэ үү</Link>.</Empty>}</section>;
}
