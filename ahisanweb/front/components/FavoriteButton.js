"use client";
import { useFavorites } from "@/lib/favorites";

export default function FavoriteButton({ kind, id, name }) {
  const fav = useFavorites();
  if (!fav) return null; // only inside the shop (FavoritesProvider)
  const { isFav, toggle } = fav;
  const on = Boolean(isFav(kind, id));

  return (
    <button
      type="button"
      className={`fav ${on ? "on" : ""}`}
      aria-pressed={on}
      aria-label={
        on ? `Remove ${name} from favorites` : `Add ${name} to favorites`
      }
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(kind, id);
      }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        style={{
          fill: on ? "#ef4444" : "transparent",
          stroke: on ? "none" : "#111827",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          transition: "all 0.2s ease",
        }}
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
}
