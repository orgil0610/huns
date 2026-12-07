'use client';
import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

// The cart lives in the browser until checkout. Storage reads/writes are guarded because they can fail.
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem('mm_cart') || '[]')); } catch { /* start empty */ } }, []);
  const save = (next) => { setItems(next); try { localStorage.setItem('mm_cart', JSON.stringify(next)); } catch { /* ignore */ } };
  const add = (p, quantity) => {
    const found = items.find((i) => i.id === p.id);
    save(found ? items.map((i) => (i.id === p.id ? { ...i, quantity: i.quantity + quantity } : i)) : [...items, { ...p, quantity }]);
  };
  const remove = (id) => save(items.filter((i) => i.id !== id));
  const clear = () => save([]);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + i.quantity * i.price_mnt, 0);
  return <Ctx.Provider value={{ items, add, remove, clear, count, total }}>{children}</Ctx.Provider>;
}
