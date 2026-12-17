'use client';
import { useFavorites } from '@/lib/favorites';
import Icon from '@/components/Icon';

export default function FavoriteButton({ kind, id, name }) {
  const fav = useFavorites();
  if (!fav) return null; // only inside the shop (FavoritesProvider)
  const on = fav.isFav(kind, id);
  return (
    <button type="button" className={`heart${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${name}: хадгалах`} onClick={() => fav.toggle(kind, id)}>
      <Icon name={on ? 'favorite_fill' : 'favorite'} size={22} />
    </button>
  );
}
