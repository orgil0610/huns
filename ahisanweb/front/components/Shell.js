'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { AvatarButton } from '@/components/Avatar';

// Top bar for both areas. On phones the links become a bottom tab bar (see globals.css).
export default function Shell({ theme, root, links, children }) {
  const path = usePathname();
  const router = useRouter();
  const { user, setUser } = useAuth();
  const on = (h) => (h === root ? path === h : path.startsWith(h));
  const signOut = () => { api.logout(); setUser(null); router.push('/shop'); };
  return (
    <div className={`theme-${theme}`}>
      <header className="top"><div className="wrap bar">
        <Link href="/shop" className="logo"><span className="mark">М</span>Малчин Маркет</Link>
        <nav className="links" aria-label="Үндсэн цэс">
          {links.map(([h, t, extra]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}>{t}{extra}</Link>)}
        </nav>
        <div className="row tight">
          {user ? <><AvatarButton /><button className="btn ghost sm" onClick={signOut}>Гарах</button></> : <>
            <Link className="btn ghost sm" href="/login?role=herder">Би малчин</Link>
            <Link className="btn sm" href="/login?role=customer">Нэвтрэх</Link></>}
        </div>
      </div></header>
      <main className="wrap page">{children}</main>
      <footer className="wrap mute small">Туршилтын өгөгдөл. Төлбөр, мессеж, малын эмчийн баталгаажуулалт удахгүй холбогдоно.</footer>
    </div>
  );
}
