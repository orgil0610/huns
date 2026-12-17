// Words and links for product categories, shared by the menu, filters and cards.
export const CATEGORY_MN = { meat: 'Мах', dairy: 'Сүүн бүтээгдэхүүн', cashmere: 'Ноолуур', wool: 'Ноос, эсгий', other: 'Бусад' };

// Herders have no cover photo of their own yet: each one always gets the same landscape.
const COVERS = 3;
export function coverFor(slug = '') {
  const number = [...slug].reduce((n, letter) => (n * 11 + letter.charCodeAt(0)) % 9973, 0);
  return `/photos/cover-${(number % COVERS) + 1}.webp`;
}
