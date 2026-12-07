'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const Ctx = createContext(null);
export const useFavorites = () => useContext(Ctx);
const EMPTY = () => ({ herder: new Set(), product: new Set() });

// Keeps the customer's hearted herders and products so every card can show a filled or empty heart.
export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const router = useRouter();
  const [ids, setIds] = useState(EMPTY);
  const [version, setVersion] = useState(0); // bumps after each change so the Favorites page refreshes

  useEffect(() => {
    if (user?.role !== 'customer') { setIds(EMPTY()); return; }
    Promise.all([api.favorites(), api.favoriteProducts()])
      .then(([h, p]) => setIds({ herder: new Set(h.favorites.map((x) => x.id)), product: new Set(p.favorites.map((x) => x.id)) }))
      .catch(() => {});
  }, [user]);

  const isFav = (kind, id) => ids[kind].has(id);

  async function toggle(kind, id) {
    if (user?.role !== 'customer') { router.push('/login?role=customer'); return; } // hearts need a customer account
    const before = ids, on = before[kind].has(id);
    const next = new Set(before[kind]);
    if (on) next.delete(id); else next.add(id);
    setIds({ ...before, [kind]: next }); // update the heart immediately
    try {
      if (kind === 'herder') await (on ? api.removeFavorite(id) : api.addFavorite(id));
      else await (on ? api.removeFavoriteProduct(id) : api.addFavoriteProduct(id));
      setVersion((v) => v + 1);
    } catch { setIds(before); } // put it back if the server refused
  }
  return <Ctx.Provider value={{ isFav, toggle, version }}>{children}</Ctx.Provider>;
}
