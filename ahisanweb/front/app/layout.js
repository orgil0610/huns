import './globals.css';
import { AuthProvider } from '@/lib/auth';

export const metadata = { title: 'Малчин Маркет', description: 'Малчин ба худалдан авагчийг шууд холбоно' };

export default function RootLayout({ children }) {
  return (
    <html lang="mn">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
