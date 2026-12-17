'use client';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useAuth } from '@/lib/auth';
import { useFavorites } from '@/lib/favorites';
import { Loading, ErrorBox } from '@/components/ui';
import { HerderCard, ProductCard } from '@/components/cards';

function List() {
  const { version } = useFavorites();
  const { data, error, loading, reload } = useApi(async () => ({ h: (await api.favorites()).favorites, p: (await api.favoriteProducts()).favorites }), [version]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.h.length && !data.p.length) return <div className="empty"><p>Таалагдсан бүтээгдэхүүн, малчны зүрхэн дээр дарвал энд хадгална.</p><Link className="btn" href="/shop/market">Бүтээгдэхүүн үзэх</Link></div>;
  return <>
    {data.p.length > 0 && <><div className="block-head first"><h2>Бүтээгдэхүүн</h2></div><div className="items">{data.p.map((p) => <ProductCard key={p.id} p={p} />)}</div></>}
    {data.h.length > 0 && <><div className="block-head"><h2>Малчид</h2></div><div className="herders">{data.h.map((h) => <HerderCard key={h.id} h={h} />)}</div></>}
  </>;
}
export default function Favorites() {
  const { user, ready } = useAuth();
  return <section className="wrap page"><h1>Хадгалсан</h1>{!ready ? <Loading /> : user?.role === 'customer' ? <List />
    : <div className="empty"><p>Хадгалахын тулд худалдан авагчаар нэвтэрнэ үү.</p><Link className="btn" href="/login?role=customer">Нэвтрэх</Link></div>}</section>;
}
