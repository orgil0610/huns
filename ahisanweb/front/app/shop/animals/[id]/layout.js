// Static export: one page file serves every id. The browser reads the real one from the address (lib/useRouteParams.js).
export const generateStaticParams = () => [{ id: '_' }];
export default function Layout({ children }) { return children; }
