'use client';
import { useRef, useState } from 'react';
import { api, assetUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fileToDataUrl } from '@/lib/image';
import Icon from '@/components/Icon';

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Round profile picture; shows initials when there is none.
export function Avatar({ src, name, size = 40 }) {
  const [broken, setBroken] = useState(false);
  const url = assetUrl(src);
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size / 2.6 }} aria-label={name} role="img">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && !broken ? <img src={url} alt="" onError={() => setBroken(true)} /> : initials(name)}
    </span>
  );
}

// Change or remove your own profile picture (herder or customer). Updates the signed-in user right away.
export function useAvatarUpload() {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (fn) => {
    setBusy(true); setErr('');
    try { const d = await fn(); setUser(d.user); return true; } catch (x) { setErr(x.message); return false; } finally { setBusy(false); }
  };
  return {
    busy, err,
    upload: (file) => run(async () => api.setAvatar(await fileToDataUrl(file, { max: 600, square: true }))),
    remove: () => run(() => api.removeAvatar()),
  };
}

// Big editor for the profile page.
export function AvatarEditor({ onChanged }) {
  const { user } = useAuth();
  const input = useRef(null);
  const { busy, err, upload, remove } = useAvatarUpload();
  const pick = async (f) => { if (f && (await upload(f))) onChanged?.('Профайл зураг солигдлоо'); };
  return (
    <div className="avedit">
      <button type="button" className="avbtn" onClick={() => input.current?.click()} disabled={busy} aria-label="Профайл зураг солих">
        <Avatar src={user?.avatar_url} name={user?.full_name} size={112} />
        <span className="avcam"><Icon name="photo_camera" size={20} /></span>
      </button>
      <div className="col">
        <b>Профайл зураг</b>
        <span className="small mute">Худалдан авагчид таны хуудас, бүтээгдэхүүн дээр энэ зургийг харна.</span>
        <div className="row tight">
          <button type="button" className="btn sm" onClick={() => input.current?.click()} disabled={busy}>{busy ? 'Хадгалж байна…' : user?.avatar_url ? 'Зураг солих' : 'Зураг оруулах'}</button>
          {user?.avatar_url && <button type="button" className="btn ghost sm" disabled={busy}
            onClick={async () => { if (window.confirm('Профайл зургаа устгах уу?') && (await remove())) onChanged?.('Профайл зураг устгагдлаа'); }}>Устгах</button>}
        </div>
        {err && <div className="alert bad" role="alert">{err}</div>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pick(f); }} />
    </div>
  );
}

// Small round button in the top bar: click to choose a new picture.
export function AvatarButton() {
  const { user } = useAuth();
  const input = useRef(null);
  const { busy, err, upload } = useAvatarUpload();
  if (!user) return null;
  return (
    <>
      <button type="button" className="avbtn sm" onClick={() => input.current?.click()} disabled={busy}
        title={err || 'Профайл зураг солих'} aria-label={`${user.full_name}: профайл зураг солих`}>
        <Avatar src={user.avatar_url} name={user.full_name} size={36} />
      </button>
      {err && <span className="small averr" role="alert" title={err}>Зураг хадгалагдсангүй</span>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
    </>
  );
}
