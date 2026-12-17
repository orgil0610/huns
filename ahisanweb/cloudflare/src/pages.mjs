// The site is exported as plain files. A page such as /shop/products/<id> exists once, as /shop/products/_ ;
// the browser reads the real id from the address. ".txt" is what Next.js loads when you click a link.
const ID_PAGES = [
  /^\/(shop\/products)\/[0-9a-f-]{36}(\.txt|\/)?$/,
  /^\/(shop\/animals)\/[0-9a-f-]{36}(\.txt|\/)?$/,
  /^\/(shop\/herders)\/[a-z0-9-]{3,60}(\.txt|\/)?$/,
  /^\/(herder\/animals)\/[0-9a-f-]{36}(\.txt|\/)?$/,
];

/** @returns the exported file for an address with an id, or null */
export function pageFor(pathname) {
  for (const pattern of ID_PAGES) {
    const match = pattern.exec(pathname);
    if (match) return `/${match[1]}/_${match[2] === '.txt' ? '.txt' : ''}`;
  }
  return null;
}
