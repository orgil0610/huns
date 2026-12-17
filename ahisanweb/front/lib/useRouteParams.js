'use client';
import { useParams, usePathname } from 'next/navigation';

// Online the site is plain files: /shop/products/<id> is served by one file made for the id "_".
// useParams() would answer "_", so the real value is taken from the address. With `next dev` both are the same.
export function useRouteParam(name) {
  const value = useParams()[name];
  const last = usePathname().split('/').filter(Boolean).at(-1);
  return value === '_' ? decodeURIComponent(last) : value;
}
