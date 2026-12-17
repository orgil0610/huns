import './styles/tokens.css';
import './globals.css';
import './styles/base.css';
import './styles/components.css';
import './styles/shop.css';
import { AuthProvider } from '@/lib/auth';

export const metadata = { title: 'Малчин Маркет', description: 'Малчин ба худалдан авагчийг шууд холбоно' };

export default function RootLayout({ children }) {
  return (
    <html lang="mn">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
