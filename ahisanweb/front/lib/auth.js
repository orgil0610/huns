'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getToken } from '@/lib/api';

const Ctx = createContext({ user: null, ready: false, setUser: () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Guests have no token: skip the request instead of sending one that is certain to fail with 401.
    if (!getToken()) { setReady(true); return; }
    api.me().then((d) => setUser(d.user)).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);
  return <Ctx.Provider value={{ user, ready, setUser }}>{children}</Ctx.Provider>;
}

// Sends visitors without the right role to the sign-in page. Returns the user once allowed.
export function useRequireRole(role) {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready && (!user || user.role !== role)) router.replace(`/login?role=${role}`);
  }, [ready, user, role, router]);
  return ready && user?.role === role ? user : null;
}
