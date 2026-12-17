'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import Icon from '@/components/Icon';
import { AvatarButton } from '@/components/Avatar';

const MENU = [
  ['/shop/market', 'Бүх бүтээгдэхүүн'], ['/shop/market?category=meat', 'Мах'], ['/shop/market?category=dairy', 'Сүүн бүтээгдэхүүн'],
  ['/shop/market?category=cashmere', 'Ноолуур'], ['/shop/market?category=wool', 'Ноос, эсгий'], ['/shop/livestock', 'Таван хошуу мал'], ['/shop/herders', 'Малчид'],
];

const Logo = () => <Link href="/shop" className="shop-logo"><span aria-hidden="true">М</span>Малчин Маркет</Link>;

function Search() {
  const router = useRouter();
  const asked = useSearchParams().get('q') ?? '';
  const [typed, setTyped] = useState(null); // null: show what the address says
  const submit = (e) => {
    e.preventDefault();
    const q = (typed ?? asked).trim();
    setTyped(null);
    router.push(q ? `/shop/market?${new URLSearchParams({ q })}` : '/shop/market');
  };
  return (
    <form className="shop-search" role="search" onSubmit={submit}>
      <Icon name="search" size={22} />
      <input type="search" aria-label="Бүтээгдэхүүн хайх" placeholder="Мах, ааруул, ноолуур хайх" maxLength={60} value={typed ?? asked} onChange={(e) => setTyped(e.target.value)} />
    </form>
  );
}

function Menu() {
  const path = usePathname(), category = useSearchParams().get('category');
  const isOn = (href) => { const [page, query] = href.split('?'); return page === '/shop/market' ? path === page && (query ? query === `category=${category}` : !category) : path.startsWith(page); };
  return (
    <nav className="shop-menu" aria-label="Ангилал"><div className="wrap">
      {MENU.map(([href, text]) => <Link key={href} href={href} aria-current={isOn(href) ? 'page' : undefined}>{text}</Link>)}
    </div></nav>
  );
}

function Account() {
  const { user, ready, setUser } = useAuth();
  const router = useRouter();
  if (!ready) return <span className="shop-account" />;
  if (!user) return <Link className="btn sm" href="/login">Нэвтрэх</Link>;
  return (
    <span className="shop-account">
      {user.role === 'herder' && <Link className="btn ghost sm" href="/herder">Миний мал</Link>}
      <AvatarButton />
      <button type="button" className="icon-btn" aria-label="Гарах" title="Гарах" onClick={() => { api.logout(); setUser(null); router.push('/shop'); }}><Icon name="logout" size={22} /></button>
    </span>
  );
}

const Count = ({ n }) => (n ? <b className="badge-count" aria-label={`${n} бараа`}>{n > 99 ? '99+' : n}</b> : null);

export default function ShopShell({ children }) {
  const { count } = useCart();
  const path = usePathname();
  const tab = (href, icon, text, extra) => (
    <Link href={href} aria-current={(href === '/shop' ? path === href : path.startsWith(href)) ? 'page' : undefined}><span><Icon name={icon} />{extra}</span>{text}</Link>
  );
  return (
    <div className="theme-customer shop">
      <a className="skip" href="#main">Үндсэн хэсэг рүү очих</a>
      <header className="shop-head">
        <div className="wrap shop-bar">
          <Logo />
          <Suspense fallback={<span className="shop-search" />}><Search /></Suspense>
          <nav className="shop-links" aria-label="Миний хэсэг">
            <Link href="/shop/orders"><Icon name="receipt_long" />Захиалга</Link>
            <Link href="/shop/favorites"><Icon name="favorite" />Хадгалсан</Link>
            <Link href="/shop/cart"><span><Icon name="shopping_bag" /><Count n={count} /></span>Сагс</Link>
          </nav>
          <Account />
        </div>
        <Suspense fallback={<div className="shop-menu" />}><Menu /></Suspense>
      </header>
      <main id="main">{children}</main>
      <footer className="shop-foot"><div className="wrap">
        <div><Logo /><p>Малчны бүтээгдэхүүнийг дундын зуучлагчгүй, шууд өөрөөс нь аваарай.</p></div>
        <nav aria-label="Худалдан авагчид"><b>Худалдан авагчид</b><Link href="/shop/market">Бүх бүтээгдэхүүн</Link><Link href="/shop/livestock">Таван хошуу мал</Link><Link href="/shop/orders">Миний захиалга</Link></nav>
        <nav aria-label="Малчинд"><b>Малчинд</b><Link href="/login?role=herder&mode=register">Малчнаар бүртгүүлэх</Link><Link href="/herder">Малчны хэсэг</Link><Link href="/shop/herders">Бүх малчин</Link></nav>
        <p className="shop-note">Туршилтын сайт. Төлбөрийг малчинтай шууд тохирно. <Link href="/shop/credits">Зургийн эх сурвалж</Link></p>
      </div></footer>
      <nav className="shop-tabs" aria-label="Доод цэс">
        {tab('/shop', 'home', 'Нүүр')}{tab('/shop/market', 'storefront', 'Зах')}{tab('/shop/herders', 'person', 'Малчид')}{tab('/shop/cart', 'shopping_bag', 'Сагс', <Count n={count} />)}{tab('/shop/orders', 'receipt_long', 'Захиалга')}
      </nav>
    </div>
  );
}
