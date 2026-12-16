'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { Loading, ErrorBox, Notice, Pill } from '@/components/ui';
import { Avatar, AvatarEditor } from '@/components/Avatar';
import { useAuth } from '@/lib/auth';

function Form({ p, reload }) {
  const { user } = useAuth();
  const [f, setF] = useState({ displayName: p.display_name, province: p.province, soum: p.soum || '', bag: p.bag || '', phone: p.phone || '', story: p.story });
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => { e.preventDefault(); setErr(''); setMsg(''); try { await api.updateProfile(f); setMsg('Профайл хадгалагдлаа'); reload(); } catch (x) { setErr(x.message); } };
  return (
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
      <form className="card form" onSubmit={save}>
        <div className="full"><AvatarEditor onChanged={(t) => { setErr(''); setMsg(t); }} /></div>
        <label className="full">Нэр<input value={f.displayName} onChange={set('displayName')} required /></label>
        <label>Аймаг<input value={f.province} onChange={set('province')} required /></label>
        <label>Сум<input value={f.soum} onChange={set('soum')} /></label>
        <label>Баг<input value={f.bag} onChange={set('bag')} /></label>
        <label>Утас<input value={f.phone} onChange={set('phone')} /></label>
        <label className="full">Миний түүх<textarea rows={4} value={f.story} onChange={set('story')} /></label>
        {err && <div className="alert bad full" role="alert">{err}</div>}<div className="full"><Notice>{msg}</Notice></div>
        <div className="full"><button className="btn">Хадгалах</button></div>
      </form>
      <div className="card"><span className="small mute">Худалдан авагчдад харагдах байдал</span><Avatar src={user?.avatar_url} name={p.display_name} size={96} />
        <h2>{p.display_name}</h2><div className="mute">{[p.province, p.soum && `${p.soum} сум`, p.bag && `${p.bag}-р баг`].filter(Boolean).join(' · ')}</div>
        <p>{p.story}</p><div className="row"><Link className="btn ghost sm" href={`/shop/herders/${p.slug}`}>Нийтийн хуудсыг нээх</Link></div></div>
    </div>
  );
}
export default function Profile() {
  const { data, error, loading, reload } = useApi(() => api.profile(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return <section><h1>Миний профайл</h1><Form p={data.profile} reload={reload} /></section>;
}
