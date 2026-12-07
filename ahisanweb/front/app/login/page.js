'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

function Form() {
  const params = useSearchParams();
  const router = useRouter();
  const { setUser } = useAuth();
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState(params.get('role') === 'customer' ? 'customer' : 'herder');
  const [f, setF] = useState({ email: '', password: '', fullName: '', province: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const d = mode === 'login' ? await api.login({ email: f.email, password: f.password }) : await api.register({ ...f, role });
      setUser(d.user);
      router.push(d.user.role === 'herder' ? '/herder' : '/shop');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <div className={`wrap login theme-${role}`}>
      <form className="card" onSubmit={submit} style={{ gap: 14 }}>
        <h1>{mode === 'login' ? 'Нэвтрэх' : 'Бүртгүүлэх'}</h1>
        <div className="row tight">
          {[['login', 'Нэвтрэх'], ['register', 'Бүртгүүлэх']].map(([k, t]) => <button type="button" key={k} className={`btn sm ${mode === k ? '' : 'ghost'}`} onClick={() => setMode(k)}>{t}</button>)}
        </div>
        <div className="row tight">
          {[['herder', 'Би малчин'], ['customer', 'Би худалдан авагч']].map(([k, t]) => <button type="button" key={k} className={`btn sm ${role === k ? '' : 'ghost'}`} onClick={() => setRole(k)} disabled={mode === 'login' && false}>{t}</button>)}
        </div>
        {mode === 'register' && <label>Овог нэр<input value={f.fullName} onChange={set('fullName')} required /></label>}
        {mode === 'register' && role === 'herder' && <label>Аймаг<input value={f.province} onChange={set('province')} required /></label>}
        <label>Имэйл<input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
        <label>Нууц үг (8+ тэмдэгт)<input type="password" minLength={8} value={f.password} onChange={set('password')} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {err && <div className="alert bad" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Түр хүлээнэ үү…' : mode === 'login' ? 'Нэвтрэх' : 'Бүртгүүлэх'}</button>
        <Link href="/shop" className="small">‹ Дэлгүүр рүү буцах</Link>
      </form>
    </div>
  );
}
export default function Login() { return <Suspense><Form /></Suspense>; }
