'use client';
import { useContext, useEffect, useSyncExternalStore } from 'react';
import { SeedContext } from './seed';
import { Me, api, save, session } from './api';

export type Profile = Me & {
  email?: string;
  bio?: string | null;
  avatarUrl?: string | null;
  createdAt?: string;
};

let me: Profile | undefined;

export function setMe(p: Profile | undefined) {
  me = p;
  const s = session();
  if (s && p) save({ ...s, user: { id: p.id, name: p.name, role: p.role } });
  dispatchEvent(new Event('me'));
}

const subscribe = (f: () => void) => {
  addEventListener('me', f);
  return () => removeEventListener('me', f);
};

// mostra o que está salvo na sessão e completa com foto e e-mail assim que a API responde
export function useMe() {
  const seed = useContext(SeedContext).me as Profile | undefined;
  // no servidor `me` nunca é preenchido: nada de um usuário vaza para outro
  const value = useSyncExternalStore(
    subscribe,
    () => me ?? seed,
    () => seed,
  );
  useEffect(() => {
    const s = session();
    if (!s) {
      location.href = '/';
      return;
    }
    if (!me) setMe(seed ?? s.user);
    if (!me?.email) api<Profile>('me').then(setMe, () => {});
  }, []);
  return value;
}

export async function logout() {
  await api('auth/logout', 'POST').catch(() => {});
  save(null);
  me = undefined;
  location.href = '/';
}
