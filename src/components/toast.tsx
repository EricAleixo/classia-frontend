'use client';
import { useEffect, useState } from 'react';

export const toast = (text: string, ok = true) =>
  dispatchEvent(new CustomEvent('toast', { detail: { text, ok } }));

export default function Toaster() {
  const [t, setT] = useState<{ text: string; ok: boolean }>();
  useEffect(() => {
    const show = (e: Event) => setT((e as CustomEvent).detail);
    addEventListener('toast', show);
    return () => removeEventListener('toast', show);
  }, []);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => setT(undefined), 4000);
    return () => clearTimeout(id);
  }, [t]);
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-20 md:bottom-6 md:left-auto md:right-6 z-50 pointer-events-none flex justify-center"
    >
      {t && (
        <p
          className={`card !py-3 shadow-lg font-semibold ${t.ok ? 'text-success !border-success' : 'text-destructive !border-destructive'}`}
        >
          {t.text}
        </p>
      )}
    </div>
  );
}
