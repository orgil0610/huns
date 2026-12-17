'use client';
import ShopShell from '@/components/shop/ShopShell';
import { CartProvider } from '@/lib/cart';
import { FavoritesProvider } from '@/lib/favorites';

// Browsing is open to everyone. Hearts, checkout, orders and favorites ask for a customer sign-in.
export default function ShopLayout({ children }) {
  return <CartProvider><FavoritesProvider><ShopShell>{children}</ShopShell></FavoritesProvider></CartProvider>;
}
