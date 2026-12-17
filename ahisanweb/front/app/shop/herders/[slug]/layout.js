// Static export: one page file serves every slug. The browser reads the real one from the address (lib/useRouteParams.js).
export const generateStaticParams = () => [{ slug: '_' }];
export default function Layout({ children }) { return children; }
