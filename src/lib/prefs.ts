'use client';
import { useSyncExternalStore } from 'react';

// preferências ficam no navegador; a classe no <html> é aplicada antes da primeira pintura (layout.tsx)
export type Pref = 'tema' | 'menu-recolhido' | 'sem-animacao' | 'cursos-visao';

const read = (k: Pref) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};

export function setPref(k: Pref, v: string) {
  localStorage.setItem(k, v);
  if (k === 'tema') document.documentElement.classList.toggle('dark', v === 'dark');
  if (k === 'sem-animacao') document.documentElement.classList.toggle('no-motion', v === '1');
  dispatchEvent(new Event('prefs'));
}

const subscribe = (f: () => void) => {
  addEventListener('prefs', f);
  return () => removeEventListener('prefs', f);
};

export const usePref = (k: Pref) =>
  useSyncExternalStore(
    subscribe,
    () => read(k),
    () => '',
  );
