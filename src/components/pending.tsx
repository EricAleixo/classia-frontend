'use client';
import { Button } from './motion';
import { useEffect, useRef } from 'react';
import { api, useLoad } from '@/lib/api';
import { Panel } from './ui';
import { toast } from './toast';

// pedidos do aluno; some sozinho quando não há nenhum
export function PendingRequests({
  refresh,
  onApproved,
}: {
  refresh: number;
  onApproved: () => void;
}) {
  const { data, reload } = useLoad<any[]>('classrooms/requests');
  const count = useRef(0),
    approved = useRef(onApproved);
  approved.current = onApproved;
  useEffect(() => {
    reload();
  }, [refresh, reload]);
  useEffect(() => {
    const t = setInterval(reload, 15000);
    return () => clearInterval(t);
  }, [reload]);
  useEffect(() => {
    if (data && data.length < count.current) approved.current();
    count.current = data?.length ?? 0;
  }, [data]);
  if (!data?.length) return null;
  return (
    <Panel title="Aguardando aprovação">
      <ul className="rows">
        {data.map(r => (
          <li key={r.classroomId} className="row flex-wrap">
            <span className="mr-auto min-w-0">
              <b className="block break-words">{r.name}</b>
              <span className="block text-sm text-muted">Professor(a): {r.teacher}</span>
            </span>
            <span className="pill warn">Pendente</span>
            <Button
              className="btn ghost small"
              aria-label={`Cancelar pedido para ${r.name}`}
              onClick={() =>
                api(`classrooms/${r.classroomId}/request`, 'DELETE').then(reload, e =>
                  toast(e.message, false),
                )
              }
            >
              Cancelar
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
