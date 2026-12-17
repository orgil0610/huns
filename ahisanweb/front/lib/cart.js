'use client';
import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

// What the cart remembers about a product. Prices are only for display: the server charges its own.
export const cartItem = (p) => ({
  id: p.id, name: p.name, price_mnt: p.price_mnt, unit: p.unit, herder_name: p.herder_name, image_url: p.image_url,
  species_code: p.species_code, stock: p.quantity_available, pickup: p.pickup_available, delivery: p.delivery_available,
});

// The cart lives in the browser until checkout. Storage reads/writes are guarded because they can fail.
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem('mm_cart') || '[]')); } catch { /* start empty */ } }, []);
  const save = (next) => { setItems(next); try { localStorage.setItem('mm_cart', JSON.stringify(next)); } catch { /* ignore */ } };
  const limit = (item, quantity) => Math.max(1, item.stock ? Math.min(quantity, item.stock) : quantity);
  const add = (p, quantity) => {
    const found = items.find((i) => i.id === p.id);
    save(found ? items.map((i) => (i.id === p.id ? { ...i, ...p, quantity: limit(p, i.quantity + quantity) } : i)) : [...items, { ...p, quantity: limit(p, quantity) }]);
  };
  const setQuantity = (id, quantity) => save(items.map((i) => (i.id === id ? { ...i, quantity: limit(i, quantity) } : i)));
  const remove = (id) => save(items.filter((i) => i.id !== id));
  const clear = () => save([]);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + i.quantity * i.price_mnt, 0);
  return <Ctx.Provider value={{ items, add, setQuantity, remove, clear, count, total }}>{children}</Ctx.Provider>;
}
