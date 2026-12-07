'use client';
import Shell from '@/components/Shell';
import { CartProvider, useCart } from '@/lib/cart';
import { FavoritesProvider } from '@/lib/favorites';

function Inner({ children }) {
  const { count } = useCart();
  const links = [['/shop', 'Нүүр'], ['/shop/livestock', 'Мал'], ['/shop/market', 'Зах'],
    ['/shop/cart', 'Сагс', count ? ` (${count})` : ''], ['/shop/orders', 'Захиалга'], ['/shop/favorites', 'Хадгалсан']];
  return <Shell theme="customer" root="/shop" links={links}>{children}</Shell>;
}
// Browsing is open to everyone. Hearts, checkout, orders and favorites ask for a customer sign-in.
export default function ShopLayout({ children }) {
  return <CartProvider><FavoritesProvider><Inner>{children}</Inner></FavoritesProvider></CartProvider>;
}
