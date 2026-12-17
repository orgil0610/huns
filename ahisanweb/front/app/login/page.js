'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const PROVINCES = ['Архангай', 'Баян-Өлгий', 'Баянхонгор', 'Булган', 'Говь-Алтай', 'Говьсүмбэр', 'Дархан-Уул', 'Дорноговь', 'Дорнод', 'Дундговь', 'Завхан',
  'Орхон', 'Өвөрхангай', 'Өмнөговь', 'Сүхбаатар', 'Сэлэнгэ', 'Төв', 'Увс', 'Улаанбаатар', 'Ховд', 'Хөвсгөл', 'Хэнтий'];

function Form() {
  const params = useSearchParams(), router = useRouter();
  const { setUser } = useAuth();
  const [joining, setJoining] = useState(params.get('mode') === 'register');
  const [role, setRole] = useState(params.get('role') === 'herder' ? 'herder' : 'customer');
  const [f, setF] = useState({ email: '', password: '', fullName: '', province: '' });
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const d = joining ? await api.register({ ...f, role }) : await api.login({ email: f.email, password: f.password });
      setUser(d.user);
      router.push(d.user.role === 'herder' ? '/herder' : '/shop');
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <div className="theme-customer signin">
      <div className="signin-photo" aria-hidden="true" />
      <main>
        <Link href="/shop" className="shop-logo"><span aria-hidden="true">М</span>Малчин Маркет</Link>
        <form onSubmit={submit}>
          <h1>{joining ? 'Бүртгүүлэх' : 'Нэвтрэх'}</h1>
          {joining && <>
            <fieldset className="who"><legend>Та хэн бэ?</legend>
              {[['customer', 'Худалдан авагч', 'Бүтээгдэхүүн захиална'], ['herder', 'Малчин', 'Мал, бүтээгдэхүүнээ зарна']].map(([value, title, text]) => (
                <label key={value}><input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} /><span><b>{title}</b><small>{text}</small></span></label>))}</fieldset>
            <label>Овог нэр<input value={f.fullName} onChange={set('fullName')} required maxLength={120} autoComplete="name" /></label>
            {role === 'herder' && <label>Аймаг<select value={f.province} onChange={set('province')} required><option value="" disabled>Сонгох</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></label>}
          </>}
          <label>Имэйл<input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
          <label>Нууц үг<input type="password" minLength={8} value={f.password} onChange={set('password')} required autoComplete={joining ? 'new-password' : 'current-password'} aria-describedby={joining ? 'password-rule' : undefined} /></label>
          {joining && <p id="password-rule" className="hint">8 ба түүнээс олон тэмдэгт.</p>}
          {err && <div className="alert bad" role="alert">{err}</div>}
          <button className="btn big block" disabled={busy}>{busy ? 'Түр хүлээнэ үү' : joining ? 'Бүртгүүлэх' : 'Нэвтрэх'}</button>
        </form>
        <p>{joining ? 'Бүртгэлтэй юу?' : 'Бүртгэлгүй юу?'} <button type="button" className="text-btn" onClick={() => { setJoining(!joining); setErr(''); }}>{joining ? 'Нэвтрэх' : 'Бүртгүүлэх'}</button></p>
      </main>
    </div>
  );
}
export default function Login() { return <Suspense><Form /></Suspense>; }
