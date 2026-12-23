'use client';
import { useEffect, useState } from 'react';
import { CircleHelp, TriangleAlert } from 'lucide-react';
import Dialog from './dialog';
import { Button } from './motion';

type Ask = {
  title: string;
  text: string;
  action: string;
  danger?: boolean;
  done: (ok: boolean) => void;
};

// substitui o confirm() do navegador, no mesmo padrão dos outros modais
export const ask = (options: Omit<Ask, 'done'>) =>
  new Promise<boolean>(done =>
    dispatchEvent(new CustomEvent('ask', { detail: { ...options, done } })),
  );

export default function ConfirmHost() {
  const [q, setQ] = useState<Ask>();
  useEffect(() => {
    const show = (e: Event) => setQ((e as CustomEvent<Ask>).detail);
    addEventListener('ask', show);
    return () => removeEventListener('ask', show);
  }, []);
  if (!q) return null;
  let ok = false;
  return (
    <Dialog
      title={q.title}
      icon={q.danger ? TriangleAlert : CircleHelp}
      color={q.danger ? 'tone-4' : 'tone-0'}
      onClose={() => {
        setQ(undefined);
        q.done(ok);
      }}
    >
      {close => (
        <>
          <p className="pb-5">{q.text}</p>
          <div className="modal-foot">
            <Button className="btn ghost" onClick={close}>
              Cancelar
            </Button>
            <Button
              className={q.danger ? 'btn danger' : 'btn'}
              onClick={() => {
                ok = true;
                close();
              }}
            >
              {q.action}
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
